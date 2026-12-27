import mongoose from "mongoose";

const schoolChatRoomSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "" },
    type: {
      type: String,
      enum: ["direct", "group", "class", "school"],
      default: "direct",
    },
    stage: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolStage", default: null },
    classroom: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", index: true }],
    isActive: { type: Boolean, default: true },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

schoolChatRoomSchema.index({ type: 1, classroom: 1 });
schoolChatRoomSchema.index({ members: 1, isActive: 1 });
schoolChatRoomSchema.index({ lastMessageAt: -1 });

export const schoolChatRoomModel =
  mongoose.models.SchoolChatRoom ||
  mongoose.model("SchoolChatRoom", schoolChatRoomSchema);
