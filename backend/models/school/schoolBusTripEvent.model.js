import mongoose from "mongoose";
const schoolBusTripEventSchema = new mongoose.Schema({
  bus: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolBus", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true },
  direction: { type: String, enum: ["board", "alight"], required: true },
  timestamp: { type: Date, required: true },
  method: { type: String, enum: ["MANUAL", "HAND_BIOMETRIC", "FACE_BIOMETRIC", "BARCODE_QR"], default: "MANUAL" },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });
schoolBusTripEventSchema.index({ bus: 1, timestamp: -1 });
export const schoolBusTripEventModel = mongoose.model("SchoolBusTripEvent", schoolBusTripEventSchema);

