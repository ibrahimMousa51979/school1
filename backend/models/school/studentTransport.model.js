import mongoose from "mongoose";
const studentTransportSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true },
  bus: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolBus", required: true },
  route: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolBusRoute", required: true },
  stopName: { type: String, required: true, trim: true },
  active: { type: Boolean, default: true },
}, { timestamps: true });
studentTransportSchema.index({ student: 1, active: 1 }, { unique: true, partialFilterExpression: { active: true } });
export const studentTransportModel = mongoose.model("StudentTransport", studentTransportSchema);

