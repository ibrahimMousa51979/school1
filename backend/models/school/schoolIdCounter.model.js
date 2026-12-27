import mongoose from "mongoose";
const schoolIdCounterSchema = new mongoose.Schema({ _id: String, sequence: { type: Number, default: 0 } }, { versionKey: false });
export const schoolIdCounterModel = mongoose.model("SchoolIdCounter", schoolIdCounterSchema);

