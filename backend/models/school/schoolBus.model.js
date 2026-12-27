import mongoose from "mongoose";
const schoolBusSchema = new mongoose.Schema({
  busNumber: { type: String, required: true, trim: true, uppercase: true, unique: true },
  plateNumber: { type: String, required: true, trim: true, uppercase: true, unique: true },
  capacity: { type: Number, required: true, min: 1 },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  supervisor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  route: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolBusRoute", default: null },
  active: { type: Boolean, default: true },
  inspectionDue: { type: Date, default: null },
}, { timestamps: true });
export const schoolBusModel = mongoose.model("SchoolBus", schoolBusSchema);

