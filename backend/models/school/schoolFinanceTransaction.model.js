import mongoose from "mongoose";
const schoolFinanceTransactionSchema = new mongoose.Schema({
  reference: { type: String, required: true, unique: true },
  kind: { type: String, enum: ["income", "expense"], required: true },
  category: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, default: "AED", uppercase: true },
  date: { type: Date, required: true, default: Date.now },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", default: null },
  invoice: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolInvoice", default: null },
  payment: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolPayment", default: null },
  paymentMethod: { type: String, enum: ["cash", "card", "bank_transfer", "cheque", "other"], default: "other" },
  status: { type: String, enum: ["posted", "void"], default: "posted" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
schoolFinanceTransactionSchema.index({ date: -1, kind: 1 });
export const schoolFinanceTransactionModel = mongoose.model("SchoolFinanceTransaction", schoolFinanceTransactionSchema);

