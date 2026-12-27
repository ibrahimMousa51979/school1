import mongoose from "mongoose";

const schoolSubjectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  nameAr: { type: String, trim: true, default: "" },
  nameEn: { type: String, trim: true, default: "" },
  code: { type: String, required: true, trim: true, uppercase: true },
  stage: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage", default: null },
  description: { type: String, trim: true, default: "" },
  active: { type: Boolean, default: true },
}, { timestamps: true });

schoolSubjectSchema.index({ code: 1 }, { unique: true });
export const schoolSubjectModel = mongoose.model("SchoolSubject", schoolSubjectSchema);
