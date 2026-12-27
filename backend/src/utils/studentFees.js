import { schoolInvoiceModel } from "../../models/school/schoolInvoice.model.js";

// Fees status for a set of students, derived from their (non-cancelled)
// invoices: paid = everything settled, partial = some paid, unpaid = nothing
// paid yet, no_invoice = no invoice issued yet.
export async function feesSummaryByStudent(studentIds) {
  const ids = (studentIds || []).map(String);
  const map = new Map(ids.map((id) => [id, { feesStatus: "no_invoice", feesTotal: 0, feesPaid: 0, feesRemaining: 0, invoiceCount: 0 }]));
  if (!ids.length) return map;
  const rows = await schoolInvoiceModel.aggregate([
    { $match: { student: { $in: ids.map((id) => new schoolInvoiceModel.base.Types.ObjectId(id)) }, status: { $ne: "cancelled" } } },
    { $group: { _id: "$student", total: { $sum: "$amount" }, paid: { $sum: "$paidAmount" }, count: { $sum: 1 } } },
  ]);
  for (const row of rows) {
    const total = Math.round(row.total * 100) / 100;
    const paid = Math.round(row.paid * 100) / 100;
    const remaining = Math.max(0, Math.round((total - paid) * 100) / 100);
    map.set(String(row._id), {
      feesStatus: remaining <= 0 ? "paid" : paid > 0 ? "partial" : "unpaid",
      feesTotal: total,
      feesPaid: paid,
      feesRemaining: remaining,
      invoiceCount: row.count,
    });
  }
  return map;
}
