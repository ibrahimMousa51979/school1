import mongoose from "mongoose";

const schoolBehaviorSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", required: true, index: true },
    type: {
      type: String,
      enum: ["positive", "negative"],
      required: true,
    },
    category: {
      type: String,
      enum: [
        "academic", "attendance", "behavior", "uniform", "bullying",
        "honesty", "helpfulness", "leadership", "participation", "other"
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    titleAr: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    descriptionAr: { type: String, trim: true, default: "" },
    points: { type: Number, default: 0 },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass" },
    date: { type: Date, default: Date.now },
    parentNotified: { type: Boolean, default: false },
    actionTaken: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

schoolBehaviorSchema.index({ student: 1, date: -1 });
schoolBehaviorSchema.index({ type: 1, date: -1 });

export const schoolBehaviorModel =
  mongoose.models.SchoolBehavior ||
  mongoose.model("SchoolBehavior", schoolBehaviorSchema);