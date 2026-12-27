import mongoose from "mongoose";

const schoolPaymentSchema = new mongoose.Schema(
  {
    invoice: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolInvoice", required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true, index: true },
    payer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "AED", uppercase: true },
    method: {
      type: String,
      enum: ["online_card", "bank_transfer", "pos_terminal", "cash"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "cancelled", "refunded"],
      default: "pending",
      index: true,
    },
    transactionReference: { type: String, trim: true, index: true, sparse: true, unique: true },
    gatewayResponse: { type: mongoose.Schema.Types.Mixed, default: {} },
    proofUrl: { type: String, trim: true },
    proofUploadedAt: { type: Date },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    verifiedAt: { type: Date },
    notes: { type: String, trim: true, default: "" },
    idempotencyKey: { type: String, trim: true, index: true, sparse: true },
  },
  { timestamps: true }
);

schoolPaymentSchema.index({ invoice: 1, status: 1 });
schoolPaymentSchema.index({ student: 1, createdAt: -1 });

export const schoolPaymentModel =
  mongoose.models.SchoolPayment ||
  mongoose.model("SchoolPayment", schoolPaymentSchema);