import mongoose from "mongoose";

const teachingAssignmentSchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolSubject", required: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
  academicYear: { type: String, required: true, trim: true },
}, { timestamps: true });

teachingAssignmentSchema.index({ teacher: 1, subject: 1, classroom: 1, academicYear: 1 }, { unique: true });
export const teachingAssignmentModel = mongoose.model("TeachingAssignment", teachingAssignmentSchema);

