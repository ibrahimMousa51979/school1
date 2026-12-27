import mongoose from "mongoose";
const componentScoreSchema = new mongoose.Schema({
  tasks: { type: Number, default: 0, min: 0 },
  reading: { type: Number, default: 0, min: 0 },
  homework: { type: Number, default: 0, min: 0 },
  participation: { type: Number, default: 0, min: 0 },
  finalExam: { type: Number, default: 0, min: 0 },
}, { _id: false });
const schoolMarkSchema = new mongoose.Schema({
  exam: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolExam", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true },
  marks: { type: Number, required: true, min: 0 },
  components: { type: componentScoreSchema, default: undefined },
  percentage: { type: Number, required: true, min: 0, max: 100 },
  letterGrade: { type: String, required: true },
  comments: { type: String, trim: true, default: "" },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
schoolMarkSchema.index({ exam: 1, student: 1 }, { unique: true });
export const schoolMarkModel = mongoose.model("SchoolMark", schoolMarkSchema);
