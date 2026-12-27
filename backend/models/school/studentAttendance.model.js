import mongoose from "mongoose";
const studentAttendanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true },
  classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
  date: { type: String, required: true },
  status: { type: String, enum: ["Present", "Absent", "Late", "Excused"], default: "Present" },
  checkIn: { type: Date, default: null },
  checkOut: { type: Date, default: null },
  movements: [{ type: { type: String, enum: ["in", "out"], required: true }, timestamp: { type: Date, required: true }, recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, method: { type: String, enum: ["MANUAL", "HAND_BIOMETRIC", "FACE_BIOMETRIC", "BARCODE_QR"], default: "MANUAL" } }],
  note: { type: String, trim: true, default: "" },
}, { timestamps: true });
studentAttendanceSchema.index({ student: 1, date: 1 }, { unique: true });
export const studentAttendanceModel = mongoose.model("StudentAttendance", studentAttendanceSchema);

