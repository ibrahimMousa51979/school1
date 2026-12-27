import mongoose from "mongoose";

// Pending password change for a signed-in user, confirmed by a one-time code
// sent to the user's email and (when configured) phone by SMS.
// The code itself is never stored, only an HMAC hash of it, and the new
// password is stored already bcrypt-hashed.
const passwordChangeOtpSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  codeHash: { type: String, required: true, select: false },
  newPasswordHash: { type: String, required: true, select: false },
  channels: { type: [String], enum: ["email", "sms"], default: [] },
  expiresAt: { type: Date, required: true },
  requestedAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  codeLength: { type: Number, enum: [4, 6], default: 6 },
}, { timestamps: true });
passwordChangeOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const passwordChangeOtpModel = mongoose.models.PasswordChangeOtp || mongoose.model("PasswordChangeOtp", passwordChangeOtpSchema);
