import mongoose from "mongoose";
const methods = ["MANUAL", "HAND_BIOMETRIC", "FACE_BIOMETRIC", "BARCODE_QR"];
const schoolAttendanceSettingsSchema = new mongoose.Schema({
  _id: { type: String, default: "global" },
  enabledMethods: { type: [{ type: String, enum: methods }], default: methods },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true, _id: false });
export const schoolAttendanceSettingsModel = mongoose.model("SchoolAttendanceSettings", schoolAttendanceSettingsSchema);
export { methods as SCHOOL_ATTENDANCE_METHODS };

