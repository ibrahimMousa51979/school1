import mongoose from "mongoose";
const passwordResetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  codeHash: { type: String, required: true, select: false },
  channels: { type: [String], enum: ["email", "sms"], default: [] },
  expiresAt: { type: Date, required: true },
  requestedAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  codeLength: { type: Number, enum: [4, 6], default: 6 },
}, { timestamps: true });
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const passwordResetModel = mongoose.models.PasswordReset || mongoose.model("PasswordReset", passwordResetSchema);
