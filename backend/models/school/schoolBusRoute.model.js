import mongoose from "mongoose";
const schoolBusRouteSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  area: { type: String, trim: true, default: "" },
  stops: [{ name: { type: String, required: true, trim: true }, order: { type: Number, required: true }, pickupTime: { type: String, trim: true, default: "" } }],
  active: { type: Boolean, default: true },
}, { timestamps: true });
export const schoolBusRouteModel = mongoose.model("SchoolBusRoute", schoolBusRouteSchema);

