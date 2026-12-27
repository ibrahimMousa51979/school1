import { schoolDocumentModel } from "../../../models/school/schoolDocument.model.js";
import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { isSafeHttpUrl } from "../../utils/safeUrl.js";
import { audienceFilter, canSeeAudience, LEADER_ROLES } from "../../utils/audience.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function handleError(res, error, fallback) {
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
    // ignore
  }
}

export const listDocuments = async (req, res) => {
  try {
    const { category, student, limit = 100 } = req.query || {};
    const filter = {};

    if (category) filter.category = category;
    if (student) filter.student = student;
    if (!LEADER_ROLES.includes(req.user.role)) {
      // Non-leaders: only public/audience documents, and student documents
      // only for their own linked children (parent) or themselves (student).
      const visible = [{ ...audienceFilter(req.user.role), student: null }, { isPublic: true, student: null }];
      if (req.user.role === "parent") {
        const guardian = await schoolGuardianModel.findOne({ user: req.user._id }).select("students");
        visible.push({ student: { $in: guardian?.students || [] } });
      } else if (req.user.role === "student" && req.user.studentId) {
        visible.push({ student: req.user.studentId });
      } else if (req.user.role === "nurse") {
        visible.push({ category: "medical" });
      }
      filter.$or = visible;
    }

    const documents = await schoolDocumentModel.find(filter)
      .populate("student", "admissionNumber firstName lastName")
      .populate("uploadedBy", "name email employeeId role")
      .sort({ createdAt: -1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    return res.json({ documents });
  } catch (error) {
    return handleError(res, error, "Unable to load documents.");
  }
};

export const createDocument = async (req, res) => {
  try {
    const {
      title, titleAr, category = "other", fileUrl, fileName, fileSize = 0,
      mimeType = "", student, isPublic = false, audience = ["all"],
    } = req.body || {};

    if (!title || !fileUrl || !fileName) throw badRequest("Title, file URL, and file name are required.");
    if (!isSafeHttpUrl(fileUrl)) throw badRequest("File URL must be a valid http(s) URL.");
    if (Number(fileSize) < 0) throw badRequest("File size cannot be negative.");

    const document = await schoolDocumentModel.create({
      title,
      titleAr: titleAr || "",
      category,
      fileUrl,
      fileName,
      fileSize: Number(fileSize) || 0,
      mimeType,
      student: student || null,
      uploadedBy: req.user._id,
      isPublic,
      audience: Array.isArray(audience) ? audience : [audience],
    });

    await logAudit(req, "create", "Document", document._id, document.toObject());

    await document.populate("uploadedBy", "name email employeeId role");

    return res.status(201).json({ message: "Document uploaded.", document });
  } catch (error) {
    return handleError(res, error, "Unable to upload document.");
  }
};

export const updateDocument = async (req, res) => {
  try {
    const document = await schoolDocumentModel.findById(req.params.id);
    if (!document) return res.status(404).json({ message: "Document not found." });

    const allowed = ["title", "titleAr", "category", "fileName", "isPublic", "audience", "student"];
    const changes = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        changes[field] = { before: document[field], after: req.body[field] };
        document[field] = req.body[field];
      }
    }

    await document.save();
    await logAudit(req, "update", "Document", document._id, changes);

    return res.json({ message: "Document updated.", document });
  } catch (error) {
    return handleError(res, error, "Unable to update document.");
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const document = await schoolDocumentModel.findByIdAndDelete(req.params.id);
    if (!document) return res.status(404).json({ message: "Document not found." });

    await logAudit(req, "delete", "Document", document._id, document.toObject());

    return res.json({ message: "Document deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete document.");
  }
};

export const incrementAccess = async (req, res) => {
  try {
    const existing = await schoolDocumentModel.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Document not found." });
    let visible = LEADER_ROLES.includes(req.user.role) || existing.isPublic || canSeeAudience(req.user.role, existing.audience);
    if (existing.student && !LEADER_ROLES.includes(req.user.role)) {
      visible = req.user.role === "nurse" && existing.category === "medical";
      if (req.user.role === "parent") visible = Boolean(await schoolGuardianModel.exists({ user: req.user._id, students: existing.student }));
      if (req.user.role === "student") visible = String(req.user.studentId || "") === String(existing.student);
    }
    if (!visible) return res.status(403).json({ message: "You cannot access this document." });
    const document = await schoolDocumentModel.findByIdAndUpdate(req.params.id, { $inc: { accessCount: 1 } }, { new: true });

    return res.json({ accessCount: document.accessCount });
  } catch (error) {
    return handleError(res, error, "Unable to update access count.");
  }
};