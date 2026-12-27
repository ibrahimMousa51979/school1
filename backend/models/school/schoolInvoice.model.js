import mongoose from "mongoose";
const schoolInvoiceSchema = new mongoose.Schema({
  invoiceNumber: { type: String, required: true, unique: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true },
  academicYear: { type: String, required: true, trim: true },
  term: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
  paidAmount: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: "AED", uppercase: true },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ["unpaid", "part_paid", "paid", "cancelled"], default: "unpaid" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
schoolInvoiceSchema.index({ student: 1, academicYear: 1, term: 1 });
export const schoolInvoiceModel = mongoose.model("SchoolInvoice", schoolInvoiceSchema);

