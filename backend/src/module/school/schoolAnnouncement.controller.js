import { schoolAnnouncementModel } from "../../../models/school/schoolAnnouncement.model.js";
import { notifySchool } from "../../../models/school/schoolNotification.model.js";
import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";
import { isSafeHttpUrl } from "../../utils/safeUrl.js";
import { audienceFilter, canSeeAudience, LEADER_ROLES } from "../../utils/audience.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function handleError(res, error, fallback) {
  if (error?.code === 11000) return res.status(409).json({ message: "A record with the same unique value already exists." });
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

async function logAudit(req, action, entity, entityId, changes = {}) {
  try {
    await schoolAuditLogModel.create({
      user: req.user._id,
      action,
      entity,
      entityId,
      changes,
      ipAddress: req.ip || req.socket?.remoteAddress || "",
      userAgent: req.headers["user-agent"] || "",
    });
  } catch (e) {
    // audit failure should not break main flow
  }
}

export const listAnnouncements = async (req, res) => {
  try {
    const { audience, priority, from, to, limit = 50 } = req.query || {};
    const filter = {};
    const now = new Date();

    if (audience) filter.audience = audience;
    if (priority) filter.priority = priority;
    if (from || to) {
      filter.publishAt = {};
      if (from) filter.publishAt.$gte = new Date(from);
      if (to) filter.publishAt.$lte = new Date(to);
    }
    Object.assign(filter, audienceFilter(req.user.role));
    if (!LEADER_ROLES.includes(req.user.role)) filter.publishAt = { ...(filter.publishAt || {}), $lte: now };
    // Only show non-expired announcements
    filter.$or = [
      { expiresAt: null },
      { expiresAt: { $gt: now } },
    ];

    const announcements = await schoolAnnouncementModel.find(filter)
      .populate("author", "name email employeeId role")
      .populate("targetStages", "name code")
      .populate("targetClassrooms", "name section academicYear")
      .sort({ isPinned: -1, publishAt: -1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    const result = LEADER_ROLES.includes(req.user.role) ? announcements
      : announcements.map((a) => { const o = a.toObject(); o.readBy = o.readBy.filter((id) => String(id) === String(req.user._id)); return o; });
    return res.json({ announcements: result });
  } catch (error) {
    return handleError(res, error, "Unable to load announcements.");
  }
};

export const createAnnouncement = async (req, res) => {
  try {
    const {
      title, titleAr, content, contentAr, priority = "normal",
      audience = ["all"], targetStages = [], targetClassrooms = [],
      expiresAt, isPinned = false, attachmentUrl = "",
    } = req.body || {};

    if (!title || !content) throw badRequest("Title and content are required.");
    if (attachmentUrl && !isSafeHttpUrl(attachmentUrl)) throw badRequest("Attachment link must be a valid http(s) URL.");

    const announcement = await schoolAnnouncementModel.create({
      title,
      titleAr: titleAr || "",
      content,
      contentAr: contentAr || "",
      priority,
      audience: Array.isArray(audience) ? audience : [audience],
      targetStages: targetStages.length ? targetStages : [],
      targetClassrooms: targetClassrooms.length ? targetClassrooms : [],
      author: req.user._id,
      expiresAt: expiresAt || null,
      isPinned,
      attachmentUrl: attachmentUrl || "",
    });

    await logAudit(req, "create", "Announcement", announcement._id, announcement.toObject());
    await notifySchool({ type: "announcement", titleAr: announcement.titleAr || announcement.title, titleEn: announcement.title, bodyAr: announcement.contentAr || announcement.content, bodyEn: announcement.content, audience: ["all"], createdBy: req.user._id });

    await announcement.populate("author", "name email employeeId role");

    return res.status(201).json({ message: "Announcement created.", announcement });
  } catch (error) {
    return handleError(res, error, "Unable to create announcement.");
  }
};

export const updateAnnouncement = async (req, res) => {
  try {
    const announcement = await schoolAnnouncementModel.findById(req.params.id);
    if (!announcement) return res.status(404).json({ message: "Announcement not found." });
    if (String(announcement.author) !== String(req.user._id) && !LEADER_ROLES.includes(req.user.role)) {
      return res.status(403).json({ message: "You can only edit your own announcements." });
    }

    if (req.body.attachmentUrl && !isSafeHttpUrl(req.body.attachmentUrl)) throw badRequest("Attachment link must be a valid http(s) URL.");
    const allowed = ["title", "titleAr", "content", "contentAr", "priority", "audience", "targetStages", "targetClassrooms", "expiresAt", "isPinned", "attachmentUrl"];
    const changes = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        changes[field] = { before: announcement[field], after: req.body[field] };
        announcement[field] = req.body[field];
      }
    }

    await announcement.save();
    await logAudit(req, "update", "Announcement", announcement._id, changes);

    await announcement.populate("author", "name email employeeId role");

    return res.json({ message: "Announcement updated.", announcement });
  } catch (error) {
    return handleError(res, error, "Unable to update announcement.");
  }
};

export const deleteAnnouncement = async (req, res) => {
  try {
    const announcement = await schoolAnnouncementModel.findByIdAndDelete(req.params.id);
    if (!announcement) return res.status(404).json({ message: "Announcement not found." });

    await logAudit(req, "delete", "Announcement", announcement._id, announcement.toObject());

    return res.json({ message: "Announcement deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete announcement.");
  }
};

export const markAnnouncementRead = async (req, res) => {
  try {
    const announcement = await schoolAnnouncementModel.findOne({
      _id: req.params.id,
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } },
      ],
    });
    if (!announcement) return res.status(404).json({ message: "Announcement not found or expired." });
    if (!canSeeAudience(req.user.role, announcement.audience)) return res.status(403).json({ message: "This announcement is not addressed to you." });
    await schoolAnnouncementModel.updateOne({ _id: announcement._id }, { $addToSet: { readBy: req.user._id } });

    return res.json({ message: "Marked as read." });
  } catch (error) {
    return handleError(res, error, "Unable to mark announcement as read.");
  }
};
