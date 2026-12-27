import mongoose from "mongoose";

const schoolClassSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  section: { type: String, required: true, trim: true, default: "A" },
  stage: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage", required: true },
  academicYear: { type: String, required: true, trim: true },
  room: { type: String, trim: true, default: "" },
  capacity: { type: Number, min: 1, default: 30 },
  classTeacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  supervisor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  floorSupervisor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  active: { type: Boolean, default: true },
}, { timestamps: true });

schoolClassSchema.index({ stage: 1, name: 1, section: 1, academicYear: 1 }, { unique: true });
export const schoolClassModel = mongoose.model("SchoolClass", schoolClassSchema);

