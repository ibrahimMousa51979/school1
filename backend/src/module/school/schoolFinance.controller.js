import mongoose from "mongoose";
import { generateSchoolId } from "../../utils/schoolIds.js";
import { schoolInvoiceModel } from "../../../models/school/schoolInvoice.model.js";
import { notifySchool } from "../../../models/school/schoolNotification.model.js";
import { schoolFinanceTransactionModel } from "../../../models/school/schoolFinanceTransaction.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";

const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));
const fail = (res, message, status = 400) => res.status(status).json({ message });
const round2 = (value) => Number(Number(value).toFixed(2));
const validCurrency = (value) => /^[A-Za-z]{3}$/.test(String(value || ""));
const elevated = (user) => ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"].includes(user.role);

function invoiceNumber() { return generateSchoolId("invoice", "invoice"); }
function transactionNumber() { return generateSchoolId("transaction", "accountant"); }

export const getFinanceDashboard = async (_req, res) => {
  try {
    const [income, expense, unpaid] = await Promise.all([
      schoolFinanceTransactionModel.aggregate([{ $match: { kind: "income", status: "posted" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      schoolFinanceTransactionModel.aggregate([{ $match: { kind: "expense", status: "posted" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]),
      schoolInvoiceModel.aggregate([{ $match: { status: { $in: ["unpaid", "part_paid"] } } }, { $group: { _id: null, total: { $sum: { $subtract: ["$amount", "$paidAmount"] } } } }]),
    ]);
    const [byCurrency, overdue] = await Promise.all([
      schoolFinanceTransactionModel.aggregate([
        { $match: { status: "posted" } },
        { $group: { _id: { currency: "$currency", kind: "$kind" }, total: { $sum: "$amount" } } },
      ]),
      schoolInvoiceModel.countDocuments({ status: { $in: ["unpaid", "part_paid"] }, dueDate: { $lt: new Date() } }),
    ]);
    const currencies = {};
    for (const row of byCurrency) {
      const code = row._id.currency || "AED";
      currencies[code] ||= { income: 0, expenses: 0, balance: 0 };
      currencies[code][row._id.kind === "income" ? "income" : "expenses"] = round2(row.total);
    }
    for (const value of Object.values(currencies)) value.balance = round2(value.income - value.expenses);
    return res.json({ income: round2(income[0]?.total || 0), expenses: round2(expense[0]?.total || 0), balance: round2((income[0]?.total || 0) - (expense[0]?.total || 0)), receivables: round2(unpaid[0]?.total || 0), overdueInvoices: overdue, byCurrency: currencies });
  } catch (error) { return res.status(500).json({ message: "Unable to load finance dashboard." }); }
};

export const listInvoices = async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.student && isId(req.query.student)) filter.student = req.query.student;
  if (req.user.role === "parent") {
    const guardian = await schoolGuardianModel.findOne({ user: req.user._id });
    filter.student = { $in: guardian?.students || [] };
  }
  const invoices = await schoolInvoiceModel.find(filter).populate("student", "admissionNumber firstName lastName").sort({ dueDate: 1 }).limit(2000);
  return res.json({ invoices });
};

export const createInvoice = async (req, res) => {
  try {
    const { student, description, amount, currency = "AED" } = req.body || {};
    let { academicYear, term, dueDate } = req.body || {};
    const total = round2(amount);
    const now = new Date();
    dueDate = dueDate ? new Date(dueDate) : now;
    if (!academicYear) academicYear = now.getMonth() >= 8 ? `${now.getFullYear()}-${now.getFullYear() + 1}` : `${now.getFullYear() - 1}-${now.getFullYear()}`;
    if (!term) term = now.getMonth() >= 8 ? "Term 1" : now.getMonth() <= 2 ? "Term 2" : "Term 3";
    if (!isId(student) || !description || !Number.isFinite(total) || total <= 0 || !Number.isFinite(dueDate.getTime()) || !validCurrency(currency)) return fail(res, "Student, description, a positive amount, a valid currency, and a valid due date are required.");
    if (!await schoolStudentModel.exists({ _id: student, status: "active" })) return fail(res, "Active student not found.", 404);
    const invoice = await schoolInvoiceModel.create({ invoiceNumber: await invoiceNumber(), student, academicYear, term, description, amount: total, currency: String(currency).toUpperCase(), dueDate, createdBy: req.user._id });
    await invoice.populate("student", "admissionNumber firstName lastName");
    return res.status(201).json({ invoice });
  } catch (error) { return res.status(error.code === 11000 ? 409 : 500).json({ message: "Unable to create invoice." }); }
};

export const recordInvoicePayment = async (req, res) => {
  try {
    const { amount, paymentMethod = "other", date, description } = req.body || {};
    const payment = Number(amount);
    const invoice = await schoolInvoiceModel.findById(req.params.id);
    if (!invoice || invoice.status === "cancelled") return fail(res, "Open invoice not found.", 404);
    const rounded = Number(payment.toFixed(2));
    if (!Number.isFinite(payment) || rounded <= 0 || rounded > Number((invoice.amount - invoice.paidAmount).toFixed(2))) return fail(res, "Payment must be positive and cannot exceed the outstanding balance.");
    if (!["cash", "bank_transfer", "card", "cheque", "other"].includes(paymentMethod)) return fail(res, "Invalid payment method.");
    const paidAt = date ? new Date(date) : new Date();
    if (!Number.isFinite(paidAt.getTime())) return fail(res, "Invalid payment date.");
    // Atomic claim: only succeeds if paidAmount is still what we read.
    const claimed = await schoolInvoiceModel.findOneAndUpdate(
      { _id: invoice._id, paidAmount: invoice.paidAmount, status: { $ne: "cancelled" } },
      { $set: { paidAmount: Number((invoice.paidAmount + rounded).toFixed(2)), status: invoice.paidAmount + rounded >= invoice.amount ? "paid" : "part_paid" } },
      { new: true },
    );
    if (!claimed) return fail(res, "Invoice changed while recording payment. Please retry.", 409);
    Object.assign(invoice, claimed.toObject());
    let transaction;
    try { transaction = await schoolFinanceTransactionModel.create({
      reference: await transactionNumber(), kind: "income", category: "Tuition payment",
      description: description || `Payment for invoice ${invoice.invoiceNumber}`,
      amount: rounded, currency: invoice.currency, date: paidAt,
      student: invoice.student, invoice: invoice._id, paymentMethod, createdBy: req.user._id,
    }); } catch (e) {
      await schoolInvoiceModel.findByIdAndUpdate(invoice._id, { $set: { paidAmount: Number((invoice.paidAmount - rounded).toFixed(2)), status: invoice.paidAmount - rounded > 0 ? "part_paid" : "unpaid" } });
      throw e;
    }
    await notifySchool({ type: "payment", titleAr: "تم تأكيد دفعة مصاريف", titleEn: "Fee payment confirmed", bodyAr: `فاتورة ${invoice.invoiceNumber}: ${invoice.currency} ${rounded}`, bodyEn: `Invoice ${invoice.invoiceNumber}: ${invoice.currency} ${rounded}`, audience: ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"], createdBy: req.user._id });
    return res.status(201).json({ message: "Payment recorded.", invoice, transaction });
  } catch (error) { return res.status(500).json({ message: "Unable to record payment." }); }
};

export const listTransactions = async (req, res) => {
  const filter = {};
  if (req.query.kind && ["income", "expense"].includes(req.query.kind)) filter.kind = req.query.kind;
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = new Date(req.query.from);
    if (req.query.to) filter.date.$lte = new Date(req.query.to);
  }
  const transactions = await schoolFinanceTransactionModel.find(filter).populate("student", "admissionNumber firstName lastName").populate("createdBy", "name employeeId").sort({ date: -1 }).limit(3000);
  return res.json({ transactions });
};

export const createTransaction = async (req, res) => {
  try {
    const { kind, category, description, amount, currency = "AED", date, paymentMethod = "other", student } = req.body || {};
    const total = round2(amount);
    const postedAt = date ? new Date(date) : new Date();
    if (!["income", "expense"].includes(kind) || !category || !description || !Number.isFinite(total) || total <= 0 || !Number.isFinite(postedAt.getTime()) || !validCurrency(currency) || !["cash", "card", "bank_transfer", "cheque", "other"].includes(paymentMethod)) return fail(res, "Income/expense type, category, description, positive amount, valid currency, payment method, and date are required.");
    if (student && (!isId(student) || !await schoolStudentModel.exists({ _id: student }))) return fail(res, "Student not found.", 404);
    const transaction = await schoolFinanceTransactionModel.create({ reference: await transactionNumber(), kind, category, description, amount: total, currency: String(currency).toUpperCase(), date: postedAt, paymentMethod, student: student || null, createdBy: req.user._id });
    return res.status(201).json({ transaction });
  } catch (error) { return res.status(500).json({ message: "Unable to post transaction." }); }
};

