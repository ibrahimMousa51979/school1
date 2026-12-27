import mongoose from "mongoose";

// Sick leave certificate / register entry for a student or a staff member.
// Dates are stored as YYYY-MM-DD strings (school-local calendar days),
// matching studentAttendance.date.
const schema = new mongoose.Schema({
  certificateNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
  personType: { type: String, enum: ["student", "staff"], required: true, index: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", default: null, index: true },
  staff: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  // Snapshots so registers stay correct even if the student moves class.
  stage: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage", default: null, index: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", default: null, index: true },
  clinicVisit: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClinicVisit", default: null },
  fromDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
  toDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
  reason: { type: String, required: true, trim: true, maxlength: 250 },
  diagnosis: { type: String, trim: true, default: "", maxlength: 250 },
  notes: { type: String, trim: true, default: "", maxlength: 500 },
  status: { type: String, enum: ["active", "cancelled"], default: "active", index: true },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  cancelledAt: { type: Date, default: null },
}, { timestamps: true });

schema.index({ personType: 1, fromDate: -1 });
schema.index({ classroom: 1, fromDate: -1 });
export const schoolSickLeaveModel = mongoose.model("SchoolSickLeave", schema);
