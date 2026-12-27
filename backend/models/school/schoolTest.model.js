import mongoose from "mongoose";

// A test/quiz hosted on Google Forms and linked from the school portal.
// Targeting: subject, stage and classroom are all optional; an empty
// stage/classroom means the test is for everyone.
const schoolTestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolSubject", default: null },
    stage: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage", default: null },
    classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", default: null },
    formUrl: { type: String, required: true, trim: true },
    embedUrl: { type: String, required: true, trim: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isPublished: { type: Boolean, default: true },
    dueAt: { type: Date, default: null },
  },
  { timestamps: true }
);

schoolTestSchema.index({ isPublished: 1, createdAt: -1 });
schoolTestSchema.index({ stage: 1, classroom: 1 });

export const schoolTestModel =
  mongoose.models.SchoolTest || mongoose.model("SchoolTest", schoolTestSchema);
