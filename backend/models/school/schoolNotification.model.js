import mongoose from "mongoose";

// Top-bar notifications: generated when an announcement/test/calendar event is
// created or a payment is confirmed, plus upcoming calendar events.
const schoolNotificationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["announcement", "test", "payment", "calendar", "general"], default: "general", index: true },
    titleAr: { type: String, trim: true, default: "" },
    titleEn: { type: String, trim: true, default: "" },
    bodyAr: { type: String, trim: true, default: "" },
    bodyEn: { type: String, trim: true, default: "" },
    // "all" or specific roles that may see this notification.
    audience: { type: [String], default: ["all"] },
    dedupeKey: { type: String, trim: true, default: undefined },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

schoolNotificationSchema.index({ createdAt: -1 });
schoolNotificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });

export const schoolNotificationModel =
  mongoose.models.SchoolNotification || mongoose.model("SchoolNotification", schoolNotificationSchema);

// Fire-and-forget helper: a notification failure must never break the main action.
export async function notifySchool(payload) {
  try {
    if (payload.dedupeKey) {
      await schoolNotificationModel.updateOne(
        { dedupeKey: payload.dedupeKey },
        { $setOnInsert: payload },
        { upsert: true }
      );
    } else {
      await schoolNotificationModel.create(payload);
    }
  } catch {
    // ignore duplicate-key / notification errors
  }
}
