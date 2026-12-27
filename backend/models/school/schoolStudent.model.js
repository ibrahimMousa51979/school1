import mongoose from "mongoose";

const schoolStudentSchema = new mongoose.Schema({
  admissionNumber: { type: String, required: true, trim: true, uppercase: true, unique: true },
  firstName: { type: String, required: true, trim: true },
  middleName: { type: String, trim: true, default: "" },
  lastName: { type: String, required: true, trim: true },
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, enum: ["female", "male", "unspecified"], default: "unspecified" },
  stage: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage", required: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
  academicYear: { type: String, required: true, trim: true },
  guardians: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolGuardian" }],
  status: { type: String, enum: ["active", "withdrawn", "graduated", "transferred"], default: "active" },
  uniform: {
    received: { type: Boolean, default: false },
    receivedAt: { type: Date, default: null },
    size: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
  },
  medicalNotes: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  enrolledAt: { type: Date, default: Date.now },
}, { timestamps: true });

schoolStudentSchema.index({ classroom: 1, status: 1 });
export const schoolStudentModel = mongoose.model("SchoolStudent", schoolStudentSchema);

