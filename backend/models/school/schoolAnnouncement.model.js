import mongoose from "mongoose";

const schoolAnnouncementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    titleAr: { type: String, trim: true, default: "" },
    content: { type: String, required: true, trim: true },
    contentAr: { type: String, trim: true, default: "" },
    priority: { type: String, enum: ["low", "normal", "high", "urgent"], default: "normal" },
    audience: {
      type: [{
        type: String,
        enum: ["all", "parents", "students", "teachers", "staff", "admin", "stage", "classroom"],
      }],
      default: ["all"],
    },
    targetStages: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage" }],
    targetClassrooms: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass" }],
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    publishAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null },
    isPinned: { type: Boolean, default: false },
    attachmentUrl: { type: String, trim: true, default: "" },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

schoolAnnouncementSchema.index({ audience: 1, publishAt: -1 });
schoolAnnouncementSchema.index({ isPinned: 1, publishAt: -1 });

export const schoolAnnouncementModel =
  mongoose.models.SchoolAnnouncement ||
  mongoose.model("SchoolAnnouncement", schoolAnnouncementSchema);