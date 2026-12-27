import mongoose from "mongoose";
const componentMaximaSchema = new mongoose.Schema({
  tasks: { type: Number, default: 10, min: 0 },
  reading: { type: Number, default: 10, min: 0 },
  homework: { type: Number, default: 10, min: 0 },
  participation: { type: Number, default: 10, min: 0 },
  finalExam: { type: Number, default: 60, min: 0 },
}, { _id: false });
const schoolExamSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolSubject", required: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
  academicYear: { type: String, required: true, trim: true },
  periodType: { type: String, enum: ["monthly", "term"], default: "term" },
  periodLabel: { type: String, trim: true, default: "" },
  termsPerYear: { type: Number, enum: [2, 3], default: 3 },
  // Kept for existing reports and older records.
  term: { type: String, required: true, trim: true },
  examDate: { type: Date, required: true },
  maxMarks: { type: Number, required: true, min: 1 },
  assessmentComponents: { type: componentMaximaSchema },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["scheduled", "completed", "cancelled"], default: "scheduled" },
}, { timestamps: true });
schoolExamSchema.index({ classroom: 1, subject: 1, term: 1, name: 1, academicYear: 1 }, { unique: true });
export const schoolExamModel = mongoose.model("SchoolExam", schoolExamSchema);


