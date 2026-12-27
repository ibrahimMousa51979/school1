import mongoose from "mongoose";
import { schoolTestModel } from "../../../models/school/schoolTest.model.js";
import { notifySchool } from "../../../models/school/schoolNotification.model.js";
import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolStageModel } from "../../../models/school/schoolStage.model.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";
import { schoolSubjectModel } from "../../../models/school/schoolSubject.model.js";
import { LEADER_ROLES } from "../../utils/audience.js";
import { parseGoogleFormUrl } from "../../utils/googleForms.js";

const CREATOR_ROLES = [...LEADER_ROLES, "teacher"];

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function handleError(res, error, fallback) {
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

async function logAudit(req, action, entityId, changes = {}) {
  try {
    await schoolAuditLogModel.create({
      user: req.user._id,
      action,
      entity: "SchoolTest",
      entityId,
      changes,
      ipAddress: req.ip || req.socket?.remoteAddress || "",
      userAgent: req.headers["user-agent"] || "",
    });
  } catch (e) {
    // audit failure should not break main flow
  }
}

const validId = (value) => mongoose.Types.ObjectId.isValid(String(value || ""));

function cleanTarget(value, label) {
  if (value === undefined || value === null || value === "") return null;
  if (!validId(value)) throw badRequest(`Invalid ${label}.`);
  return value;
}

function readPayload(body = {}) {
  const title = String(body.title || "").trim();
  if (!title) throw badRequest("Test title is required.");
  const parsed = parseGoogleFormUrl(body.formUrl);
  if (!parsed) {
    throw badRequest("Enter a valid Google Forms link (forms.gle or docs.google.com/forms/.../viewform). Do not paste the edit link.");
  }
  let dueAt = null;
  if (body.dueAt) {
    dueAt = new Date(body.dueAt);
    if (Number.isNaN(dueAt.getTime())) throw badRequest("Invalid due date.");
  }
  return {
    title,
    description: String(body.description || "").trim(),
    subject: cleanTarget(body.subject, "subject"),
    stage: cleanTarget(body.stage, "stage"),
    classroom: cleanTarget(body.classroom, "classroom"),
    formUrl: parsed.formUrl,
    embedUrl: parsed.embedUrl,
    isPublished: body.isPublished !== false,
    dueAt,
  };
}

// Stage/classroom ids a parent (via linked children) or a student belongs to.
async function scopedTargetIds(req) {
  let students = [];
  if (req.user.role === "parent") {
    const guardian = await schoolGuardianModel.findOne({ user: req.user._id }).select("students");
    students = await schoolStudentModel.find({ _id: { $in: guardian?.students || [] } }).select("stage classroom");
  } else if (req.user.role === "student" && req.user.studentId) {
    students = await schoolStudentModel.find({ _id: req.user.studentId }).select("stage classroom");
  }
  return {
    stageIds: students.map((s) => s.stage).filter(Boolean),
    classroomIds: students.map((s) => s.classroom).filter(Boolean),
  };
}

export const listTests = async (req, res) => {
  try {
    const filter = {};
    const isCreator = CREATOR_ROLES.includes(req.user.role);
    // Only creators/leaders see unpublished tests; teachers see their own drafts.
    if (!LEADER_ROLES.includes(req.user.role)) {
      filter.$or = [{ isPublished: true }];
      if (req.user.role === "teacher") filter.$or.push({ author: req.user._id });
    }
    if (["parent", "student"].includes(req.user.role)) {
      const { stageIds, classroomIds } = await scopedTargetIds(req);
      filter.$and = [
        { $or: [{ stage: null }, { stage: { $in: stageIds } }] },
        { $or: [{ classroom: null }, { classroom: { $in: classroomIds } }] },
      ];
    }
    const tests = await schoolTestModel.find(filter)
      .populate("author", "name role")
      .populate("subject", "name nameAr nameEn code")
      .populate("stage", "name code")
      .populate("classroom", "name section academicYear")
      .sort({ createdAt: -1 })
      .limit(500);
    return res.json({ tests, canCreate: isCreator });
  } catch (error) {
    return handleError(res, error, "Unable to load tests.");
  }
};

// Options for the add-test form (teachers cannot list stages otherwise).
export const testOptions = async (req, res) => {
  try {
    const [stages, classes, subjects] = await Promise.all([
      schoolStageModel.find().select("name code").sort({ order: 1 }),
      schoolClassModel.find({ active: true }).select("name section academicYear stage").sort({ name: 1, section: 1 }),
      schoolSubjectModel.find({ active: true }).select("name nameAr nameEn code").sort({ name: 1 }),
    ]);
    return res.json({ stages, classes, subjects });
  } catch (error) {
    return handleError(res, error, "Unable to load test options.");
  }
};

export const createTest = async (req, res) => {
  try {
    const payload = readPayload(req.body);
    const test = await schoolTestModel.create({ ...payload, author: req.user._id });
    await logAudit(req, "create", test._id, test.toObject());
    if (test.isPublished) await notifySchool({ type: "test", titleAr: `اختبار جديد: ${test.title}`, titleEn: `New test: ${test.title}`, bodyAr: test.description || "", bodyEn: test.description || "", audience: ["all"], createdBy: req.user._id });
    await test.populate([
      { path: "author", select: "name role" },
      { path: "subject", select: "name nameAr nameEn code" },
      { path: "stage", select: "name code" },
      { path: "classroom", select: "name section academicYear" },
    ]);
    return res.status(201).json({ message: "Test created.", test });
  } catch (error) {
    return handleError(res, error, "Unable to create test.");
  }
};

async function loadEditable(req, res) {
  const test = await schoolTestModel.findById(req.params.id);
  if (!test) {
    res.status(404).json({ message: "Test not found." });
    return null;
  }
  if (String(test.author) !== String(req.user._id) && !LEADER_ROLES.includes(req.user.role)) {
    res.status(403).json({ message: "You can only change your own tests." });
    return null;
  }
  return test;
}

export const updateTest = async (req, res) => {
  try {
    const test = await loadEditable(req, res);
    if (!test) return undefined;
    const payload = readPayload({ ...test.toObject(), ...req.body });
    Object.assign(test, payload);
    await test.save();
    await logAudit(req, "update", test._id, payload);
    await test.populate([
      { path: "author", select: "name role" },
      { path: "subject", select: "name nameAr nameEn code" },
      { path: "stage", select: "name code" },
      { path: "classroom", select: "name section academicYear" },
    ]);
    return res.json({ message: "Test updated.", test });
  } catch (error) {
    return handleError(res, error, "Unable to update test.");
  }
};

export const deleteTest = async (req, res) => {
  try {
    const test = await loadEditable(req, res);
    if (!test) return undefined;
    await test.deleteOne();
    await logAudit(req, "delete", test._id, test.toObject());
    return res.json({ message: "Test deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete test.");
  }
};
