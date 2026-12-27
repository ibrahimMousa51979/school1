import mongoose from "mongoose";

const schoolGuardianSchema = new mongoose.Schema({
  guardianId: { type: String, required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, unique: true, sparse: true },
  fullName: { type: String, required: true, trim: true },
  relationship: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  secondaryPhone: { type: String, trim: true, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
  address: { type: String, trim: true, default: "" },
  occupation: { type: String, trim: true, default: "" },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent" }],
  emergencyContact: { type: Boolean, default: false },
}, { timestamps: true });

schoolGuardianSchema.index({ phone: 1, fullName: 1 });
export const schoolGuardianModel = mongoose.model("SchoolGuardian", schoolGuardianSchema);

