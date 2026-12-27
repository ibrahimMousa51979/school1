import mongoose from "mongoose";

const schoolDocumentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    titleAr: { type: String, trim: true, default: "" },
    category: {
      type: String,
      enum: ["student_record", "medical", "admission", "report", "policy", "other"],
      default: "other",
    },
    fileUrl: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, trim: true, default: "" },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStudent", default: null },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isPublic: { type: Boolean, default: false },
    audience: [{
      type: String,
      enum: ["all", "parents", "students", "teachers", "staff", "admin"],
    }],
    accessCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

schoolDocumentSchema.index({ category: 1, createdAt: -1 });
schoolDocumentSchema.index({ student: 1 });

export const schoolDocumentModel =
  mongoose.models.SchoolDocument ||
  mongoose.model("SchoolDocument", schoolDocumentSchema);