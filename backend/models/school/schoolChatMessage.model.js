import mongoose from "mongoose";

const schoolChatMessageSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolChatRoom", required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    content: { type: String, trim: true, default: "" },
    messageType: {
      type: String,
      enum: ["text", "image", "file", "system"],
      default: "text",
    },
    attachmentUrl: { type: String, trim: true, default: "" },
    attachmentName: { type: String, trim: true, default: "" },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

schoolChatMessageSchema.index({ room: 1, createdAt: -1 });
schoolChatMessageSchema.index({ sender: 1, createdAt: -1 });

export const schoolChatMessageModel =
  mongoose.models.SchoolChatMessage ||
  mongoose.model("SchoolChatMessage", schoolChatMessageSchema);
