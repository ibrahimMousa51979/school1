import { schoolPaymentModel } from "../../../models/school/schoolPayment.model.js";
import { schoolInvoiceModel } from "../../../models/school/schoolInvoice.model.js";
import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { schoolFinanceTransactionModel } from "../../../models/school/schoolFinanceTransaction.model.js";
import { isSafeHttpUrl } from "../../utils/safeUrl.js";
import { generateSchoolId } from "../../utils/schoolIds.js";

const round2 = (value) => Number(Number(value).toFixed(2));
const METHOD_TO_TRANSACTION = { online_card: "card", bank_transfer: "bank_transfer", pos_terminal: "card", cash: "cash" };

const FINANCE_ROLES = ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"];
async function canPayInvoice(req, invoice) {
  if (FINANCE_ROLES.includes(req.user.role)) return true;
  if (req.user.role !== "parent") return false;
  return Boolean(await schoolGuardianModel.exists({ user: req.user._id, students: invoice.student }));
}
// Atomically add a completed payment to its invoice. Returns the updated
// invoice, or null when it would overpay (invoice already settled meanwhile).
async function applyToInvoice(invoiceId, amount) {
  const value = round2(amount);
  return schoolInvoiceModel.findOneAndUpdate(
    { _id: invoiceId, status: { $ne: "cancelled" }, $expr: { $lte: [{ $add: ["$paidAmount", value] }, { $add: ["$amount", 0.001] }] } },
    [{
      $set: {
        paidAmount: { $round: [{ $add: ["$paidAmount", value] }, 2] },
        status: { $cond: [{ $gte: [{ $add: ["$paidAmount", value] }, "$amount"] }, "paid", "part_paid"] },
      },
    }],
    { new: true },
  );
}

// Every completed payment must also appear in the finance ledger, otherwise
// the dashboard income understates what was actually collected.
async function postPaymentToLedger(payment, userId) {
  const existing = await schoolFinanceTransactionModel.findOne({ payment: payment._id });
  if (existing) return existing;
  const invoice = await schoolInvoiceModel.findById(payment.invoice).select("invoiceNumber currency");
  return schoolFinanceTransactionModel.create({
    reference: await generateSchoolId("transaction", "accountant"),
    kind: "income",
    category: "Tuition payment",
    description: `Payment for invoice ${invoice?.invoiceNumber || payment.invoice}`,
    amount: round2(payment.amount),
    currency: payment.currency || invoice?.currency || "AED",
    date: payment.verifiedAt || new Date(),
    student: payment.student,
    invoice: payment.invoice,
    payment: payment._id,
    paymentMethod: METHOD_TO_TRANSACTION[payment.method] || "other",
    createdBy: userId,
  });
}

// Complete a pending payment exactly once: claim it, apply it to the invoice,
// then post it to the ledger. Rolls the claim back if applying fails.
async function completePayment(paymentId, userId, extra = {}) {
  const payment = await schoolPaymentModel.findOneAndUpdate(
    { _id: paymentId, status: "pending" },
    { $set: { status: "completed", verifiedBy: userId, verifiedAt: new Date(), ...extra } },
    { new: true },
  );
  if (!payment) return null;
  const invoice = await applyToInvoice(payment.invoice, payment.amount);
  if (!invoice) {
    await schoolPaymentModel.findByIdAndUpdate(payment._id, { $set: { status: "failed", notes: "Invoice balance was already settled." } });
    throw badRequest("This invoice has no outstanding balance for this payment.");
  }
  await postPaymentToLedger(payment, userId);
  return payment;
}

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function handleError(res, error, fallback) {
  if (error?.code === 11000) return res.status(409).json({ message: "Duplicate payment reference." });
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

async function logAudit(req, action, entity, entityId, changes = {}) {
  try {
    await schoolAuditLogModel.create({
      user: req.user._id,
      action,
      entity,
      entityId,
      changes,
      ipAddress: req.ip || req.socket?.remoteAddress || "",
      userAgent: req.headers["user-agent"] || "",
    });
  } catch (e) {
    // ignore
  }
}

export const createPaymentIntent = async (req, res) => {
  try {
    const { invoiceId, amount, paymentMethod = "online_card", idempotencyKey } = req.body || {};
    if (!invoiceId || !Number.isFinite(Number(amount)) || round2(amount) <= 0) throw badRequest("Invoice and valid amount are required.");
    if (!["online_card", "bank_transfer", "pos_terminal", "cash"].includes(paymentMethod)) throw badRequest("Invalid payment method.");
    if (idempotencyKey) {
      const existing = await schoolPaymentModel.findOne({ idempotencyKey, payer: req.user._id });
      if (existing) return res.json({ message: "Payment already recorded.", payment: existing, clientSecret: null, requiresAction: false });
    }

    const invoice = await schoolInvoiceModel.findById(invoiceId);
    if (!invoice) return res.status(404).json({ message: "Invoice not found." });
    if (!(await canPayInvoice(req, invoice))) return res.status(403).json({ message: "You cannot pay this invoice." });
    const outstanding = Number((invoice.amount - invoice.paidAmount).toFixed(2));
    if (invoice.status === "cancelled" || outstanding <= 0) throw badRequest("This invoice has no outstanding balance.");
    if (round2(amount) > outstanding) throw badRequest("Amount cannot exceed the outstanding balance.");
    // Pending payments reserve part of the balance; completed partial
    // payments must not block paying the remainder.
    const pending = await schoolPaymentModel.find({ invoice: invoiceId, status: "pending" }).select("amount");
    const pendingTotal = round2(pending.reduce((sum, item) => sum + item.amount, 0));
    if (round2(pendingTotal + round2(amount)) > outstanding) {
      throw badRequest("Pending payments already cover the outstanding balance of this invoice.");
    }

    const payment = await schoolPaymentModel.create({
      invoice: invoiceId,
      student: invoice.student,
      payer: req.user._id,
      amount: round2(amount),
      currency: invoice.currency || "AED",
      method: paymentMethod,
      status: "pending",
      idempotencyKey: idempotencyKey || `pay_${Date.now()}_${req.user._id}`,
    });

    await logAudit(req, "create", "Payment", payment._id, payment.toObject());

    // No card gateway is configured yet: this only records a pending
    // payment. A finance user confirms it after checking the bank/gateway.
    const clientSecret = null;

    return res.status(201).json({
      message: "Payment intent created.",
      payment,
      clientSecret,
      requiresAction: false,
    });
  } catch (error) {
    return handleError(res, error, "Unable to create payment intent.");
  }
};

export const confirmPayment = async (req, res) => {
  try {
    const { paymentId, transactionReference, gatewayResponse } = req.body || {};
    if (!paymentId || !transactionReference || String(transactionReference).length > 200) throw badRequest("Payment ID and transaction reference are required.");
    if (!FINANCE_ROLES.includes(req.user.role)) return res.status(403).json({ message: "Only finance staff can confirm payments." });

    const payment = await completePayment(paymentId, req.user._id, {
      transactionReference,
      gatewayResponse: (gatewayResponse && typeof gatewayResponse === "object" && !Array.isArray(gatewayResponse)) ? gatewayResponse : {},
    });
    if (!payment) {
      const existing = await schoolPaymentModel.findById(paymentId);
      if (!existing) return res.status(404).json({ message: "Payment not found." });
      throw badRequest("Payment is not in pending state.");
    }
    await logAudit(req, "confirm", "Payment", payment._id, { status: "completed" });
    return res.json({ message: "Payment confirmed successfully.", payment });
  } catch (error) {
    return handleError(res, error, "Unable to confirm payment.");
  }
};

export const recordManualPayment = async (req, res) => {
  try {
    const { invoiceId, studentId, amount, method = "cash", transactionReference, notes } = req.body || {};
    if (!invoiceId || !Number.isFinite(Number(amount)) || round2(amount) <= 0) throw badRequest("Invoice and valid amount are required.");
    if (!["pos_terminal", "bank_transfer", "cash"].includes(method)) throw badRequest("Invalid payment method.");

    const invoice = await schoolInvoiceModel.findById(invoiceId);
    if (!invoice) return res.status(404).json({ message: "Invoice not found." });
    if (studentId && String(studentId) !== String(invoice.student)) throw badRequest("Student does not match this invoice.");
    if (invoice.status === "cancelled") throw badRequest("This invoice is cancelled.");
    if (round2(amount) > round2(invoice.amount - invoice.paidAmount)) throw badRequest("Amount cannot exceed the outstanding balance.");

    const payment = await schoolPaymentModel.create({
      invoice: invoiceId,
      student: invoice.student,
      payer: req.user._id,
      amount: round2(amount),
      currency: invoice.currency || "AED",
      method,
      status: method === "bank_transfer" ? "pending" : "completed",
      transactionReference: transactionReference || null,
      notes: notes || "",
      ...(method !== "bank_transfer" ? { verifiedBy: req.user._id, verifiedAt: new Date() } : {}),
    });

    await logAudit(req, "create", "Payment", payment._id, payment.toObject());

    if (method !== "bank_transfer") {
      const applied = await applyToInvoice(invoiceId, payment.amount);
      if (!applied) {
        await schoolPaymentModel.findByIdAndUpdate(payment._id, { $set: { status: "failed", notes: "Invoice balance was already settled." } });
        throw badRequest("This invoice has no outstanding balance for this payment.");
      }
      await postPaymentToLedger(payment, req.user._id);
    }

    return res.status(201).json({ message: "Payment recorded.", payment });
  } catch (error) {
    return handleError(res, error, "Unable to record manual payment.");
  }
};

export const uploadPaymentProof = async (req, res) => {
  try {
    const { id } = req.params;
    const { proofUrl } = req.body || {};
    if (!proofUrl || !isSafeHttpUrl(proofUrl)) throw badRequest("Proof URL must be a valid http(s) URL.");

    const payment = await schoolPaymentModel.findById(id);
    if (!payment) return res.status(404).json({ message: "Payment not found." });
    if (payment.method !== "bank_transfer") throw badRequest("Proof upload is only for bank transfer payments.");
    if (String(payment.payer) !== String(req.user._id) && !FINANCE_ROLES.includes(req.user.role)) return res.status(403).json({ message: "You cannot upload proof for this payment." });

    payment.proofUrl = proofUrl;
    payment.proofUploadedAt = new Date();
    await payment.save();

    await logAudit(req, "upload_proof", "Payment", payment._id, { proofUrl });

    return res.json({ message: "Payment proof uploaded. Awaiting verification.", payment });
  } catch (error) {
    return handleError(res, error, "Unable to upload proof.");
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { status = "completed", notes } = req.body || {};
    if (!["completed", "failed", "cancelled"].includes(status)) throw badRequest("Invalid status.");

    const existing = await schoolPaymentModel.findById(id);
    if (!existing) return res.status(404).json({ message: "Payment not found." });
    if (existing.method !== "bank_transfer") throw badRequest("Only bank transfer payments require verification.");
    if (existing.status !== "pending") throw badRequest("Payment is not in pending state.");

    let payment;
    if (status === "completed") {
      payment = await completePayment(id, req.user._id, notes ? { notes } : {});
      if (!payment) throw badRequest("Payment is not in pending state.");
    } else {
      payment = await schoolPaymentModel.findOneAndUpdate(
        { _id: id, status: "pending" },
        { $set: { status, verifiedBy: req.user._id, verifiedAt: new Date(), ...(notes ? { notes } : {}) } },
        { new: true },
      );
      if (!payment) throw badRequest("Payment is not in pending state.");
    }
    await logAudit(req, "verify", "Payment", payment._id, { status, notes });
    return res.json({ message: `Payment ${status}.`, payment });
  } catch (error) {
    return handleError(res, error, "Unable to verify payment.");
  }
};

export const listPayments = async (req, res) => {
  try {
    const { status, method, student, invoice, startDate, endDate, limit = 500 } = req.query || {};
    const filter = {};
    if (status) filter.status = status;
    if (method) filter.method = method;
    if (student) filter.student = student;
    if (invoice) filter.invoice = invoice;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const payments = await schoolPaymentModel
      .find(filter)
      .populate("student", "admissionNumber firstName lastName")
      .populate("payer", "name email role")
      .populate("invoice", "invoiceNumber amount dueDate status")
      .populate("verifiedBy", "name employeeId")
      .sort({ createdAt: -1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    return res.json({ payments });
  } catch (error) {
    return handleError(res, error, "Unable to list payments.");
  }
};

export const getMyPayments = async (req, res) => {
  try {
    const { status } = req.query || {};
    const filter = { payer: req.user._id };
    if (status) filter.status = status;

    const payments = await schoolPaymentModel
      .find(filter)
      .populate("invoice", "invoiceNumber amount dueDate status description")
      .populate("student", "admissionNumber firstName lastName")
      .sort({ createdAt: -1 })
      .limit(200);

    return res.json({ payments });
  } catch (error) {
    return handleError(res, error, "Unable to load your payments.");
  }
};