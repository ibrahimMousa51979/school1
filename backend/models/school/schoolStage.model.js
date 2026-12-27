import mongoose from "mongoose";

const schoolStageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, uppercase: true },
  order: { type: Number, required: true, min: 1 },
  description: { type: String, trim: true, default: "" },
  active: { type: Boolean, default: true },
}, { timestamps: true });

schoolStageSchema.index({ code: 1 }, { unique: true });
schoolStageSchema.index({ order: 1 }, { unique: true });

export const schoolStageModel = mongoose.model("SchoolStage", schoolStageSchema);

