import mongoose from "mongoose";

const contactInquirySchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, trim: true, default: "", maxlength: 32 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  source: { type: String, enum: ["organization", "school"], required: true, index: true },
  status: { type: String, enum: ["new", "read", "resolved"], default: "new", index: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });

contactInquirySchema.index({ source: 1, createdAt: -1 });
export const contactInquiryModel = mongoose.model("ContactInquiry", contactInquirySchema);
