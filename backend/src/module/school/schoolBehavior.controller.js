import { schoolBehaviorModel } from "../../../models/school/schoolBehavior.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";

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

export const listBehaviors = async (req, res) => {
  try {
    const { student, type, category, from, to, limit = 100 } = req.query || {};
    const filter = {};

    if (student) filter.student = student;
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }

    if (req.user.role === "parent") {
      const { schoolGuardianModel } = await import("../../../models/school/schoolGuardian.model.js");
      const guardian = await schoolGuardianModel.findOne({ user: req.user._id });
      if (!guardian) return res.json({ behaviors: [] });
      filter.student = { $in: guardian.students };
    } else if (req.user.role === "student") {
      filter.student = req.user.studentId;
    }

    const behaviors = await schoolBehaviorModel.find(filter)
      .populate("student", "admissionNumber firstName lastName")
      .populate("recordedBy", "name employeeId role")
      .populate("classroom", "name section academicYear")
      .sort({ date: -1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    return res.json({ behaviors });
  } catch (error) {
    return handleError(res, error, "Unable to load behavior records.");
  }
};
export const createBehavior = async (req, res) => {
  try {
    const {
      student, type, category, title, titleAr, description, descriptionAr,
      points = 0, classroom, date, parentNotified = false, actionTaken = "",
    } = req.body || {};

    if (!student || !type || !category || !title) throw badRequest("Student, type, category, and title are required.");
    if (!["positive", "negative"].includes(type)) throw badRequest("Type must be positive or negative.");

    const studentRecord = await schoolStudentModel.findById(student);
    if (!studentRecord) return res.status(404).json({ message: "Student not found." });

    const behavior = await schoolBehaviorModel.create({
      student,
      type,
      category,
      title,
      titleAr: titleAr || "",
      description: description || "",
      descriptionAr: descriptionAr || "",
      points: Number(points) || 0,
      recordedBy: req.user._id,
      classroom: classroom || studentRecord.classroom,
      date: date || new Date(),
      parentNotified,
      actionTaken: actionTaken || "",
    });

    await logAudit(req, "create", "Behavior", behavior._id, behavior.toObject());

    await behavior.populate("student", "admissionNumber firstName lastName");
    await behavior.populate("recordedBy", "name employeeId role");

    return res.status(201).json({ message: "Behavior record created.", behavior });
  } catch (error) {
    return handleError(res, error, "Unable to create behavior record.");
  }
};

export const updateBehavior = async (req, res) => {
  try {
    const behavior = await schoolBehaviorModel.findById(req.params.id);
    if (!behavior) return res.status(404).json({ message: "Behavior record not found." });

    const allowed = ["type", "category", "title", "titleAr", "description", "descriptionAr", "points", "classroom", "date", "parentNotified", "actionTaken"];
    const changes = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        changes[field] = { before: behavior[field], after: req.body[field] };
        behavior[field] = req.body[field];
      }
    }

    await behavior.save();
    await logAudit(req, "update", "Behavior", behavior._id, changes);

    await behavior.populate("student", "admissionNumber firstName lastName");

    return res.json({ message: "Behavior record updated.", behavior });
  } catch (error) {
    return handleError(res, error, "Unable to update behavior record.");
  }
};

export const deleteBehavior = async (req, res) => {
  try {
    const behavior = await schoolBehaviorModel.findByIdAndDelete(req.params.id);
    if (!behavior) return res.status(404).json({ message: "Behavior record not found." });

    await logAudit(req, "delete", "Behavior", behavior._id, behavior.toObject());

    return res.json({ message: "Behavior record deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete behavior record.");
  }
};

export const getBehaviorSummary = async (req, res) => {
  try {
    const { student, from, to } = req.query || {};
    const filter = {};
    if (student) filter.student = student;
    if (req.user.role === "parent") {
      const { schoolGuardianModel } = await import("../../../models/school/schoolGuardian.model.js");
      const guardian = await schoolGuardianModel.findOne({ user: req.user._id });
      if (!guardian) return res.json({ positive: 0, negative: 0, byCategory: [] });
      filter.student = student && guardian.students.some((id) => String(id) === String(student)) ? student : { $in: guardian.students };
    } else if (req.user.role === "student") {
      filter.student = req.user.studentId;
    }
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
    }

    const [positive, negative] = await Promise.all([
      schoolBehaviorModel.countDocuments({ ...filter, type: "positive" }),
      schoolBehaviorModel.countDocuments({ ...filter, type: "negative" }),
    ]);

    const byCategory = await schoolBehaviorModel.aggregate([
      { $match: filter },
      { $group: { _id: "$category", count: { $sum: 1 }, totalPoints: { $sum: "$points" } } },
    ]);

    return res.json({ positive, negative, byCategory });
  } catch (error) {
    return handleError(res, error, "Unable to load behavior summary.");
  }
};

