import mongoose from "mongoose";
import { schoolNotificationModel, notifySchool } from "../../../models/school/schoolNotification.model.js";
import { schoolCalendarEventModel } from "../../../models/school/schoolCalendarEvent.model.js";

// Upcoming calendar events (next 7 days) become notifications once each.
async function ensureUpcomingEventNotifications() {
  const now = new Date();
  const inWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const events = await schoolCalendarEventModel
    .find({ startDate: { $gte: now, $lte: inWeek } })
    .sort({ startDate: 1 })
    .limit(20)
    .lean();
  for (const event of events) {
    const dateLabel = new Date(event.startDate).toISOString().slice(0, 10);
    await notifySchool({
      type: "calendar",
      titleAr: `حدث قادم: ${event.titleAr || event.title}`,
      titleEn: `Upcoming event: ${event.title}`,
      bodyAr: `التاريخ: ${dateLabel}${event.location ? ` · ${event.location}` : ""}`,
      bodyEn: `Date: ${dateLabel}${event.location ? ` · ${event.location}` : ""}`,
      audience: ["all"],
      dedupeKey: `calendar-upcoming-${event._id}`,
      createdBy: event.createdBy || null,
    });
  }
}

export const listNotifications = async (req, res) => {
  try {
    await ensureUpcomingEventNotifications();
    const filter = { $or: [{ audience: "all" }, { audience: req.user.role }] };
    const notifications = await schoolNotificationModel.find(filter).sort({ createdAt: -1 }).limit(30).lean();
    const unreadCount = await schoolNotificationModel.countDocuments({ ...filter, readBy: { $ne: req.user._id } });
    return res.json({
      unreadCount,
      notifications: notifications.map((n) => ({
        ...n,
        read: (n.readBy || []).some((id) => String(id) === String(req.user._id)),
        readBy: undefined,
      })),
    });
  } catch {
    return res.status(500).json({ message: "Unable to load notifications." });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(String(req.params.id || ""))) {
      return res.status(400).json({ message: "Invalid notification ID." });
    }
    await schoolNotificationModel.updateOne(
      { _id: req.params.id, $or: [{ audience: "all" }, { audience: req.user.role }] },
      { $addToSet: { readBy: req.user._id } }
    );
    return res.json({ message: "Notification marked as read." });
  } catch {
    return res.status(500).json({ message: "Unable to mark notification as read." });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await schoolNotificationModel.updateMany(
      { $or: [{ audience: "all" }, { audience: req.user.role }], readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    return res.json({ message: "All notifications marked as read." });
  } catch {
    return res.status(500).json({ message: "Unable to mark notifications as read." });
  }
};
