import { schoolCalendarEventModel } from "../../../models/school/schoolCalendarEvent.model.js";
import { notifySchool } from "../../../models/school/schoolNotification.model.js";
import { schoolAuditLogModel } from "../../../models/school/schoolAuditLog.model.js";
import { schoolExamModel } from "../../../models/school/schoolExam.model.js";
import { schoolTestModel } from "../../../models/school/schoolTest.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { LEADER_ROLES } from "../../utils/audience.js";

export function academicYearFor(date = new Date()) {
  const year = date.getFullYear();
  return date.getMonth() >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

// Automatic calendar entries generated from existing data (exams and
// Google-Forms tests with a date). They are virtual: editing or deleting
// the exam/test updates the calendar with no duplicate stored events.
async function automaticEvents(req, from, to) {
  const range = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  const examFilter = { status: "scheduled" };
  if (from || to) examFilter.examDate = range;
  const exams = await schoolExamModel.find(examFilter)
    .populate("subject", "name nameAr nameEn")
    .populate("classroom", "name section")
    .sort({ examDate: 1 }).limit(500);
  const events = exams.map((exam) => ({
    _id: `auto-exam-${exam._id}`,
    title: exam.name,
    titleAr: exam.name,
    description: [exam.subject?.name, exam.classroom ? `${exam.classroom.name} ${exam.classroom.section || ""}`.trim() : ""].filter(Boolean).join(" · "),
    descriptionAr: [exam.subject?.nameAr || exam.subject?.name, exam.classroom ? `${exam.classroom.name} ${exam.classroom.section || ""}`.trim() : ""].filter(Boolean).join(" · "),
    type: "exam",
    startDate: exam.examDate,
    endDate: exam.examDate,
    allDay: true,
    academicYear: exam.academicYear,
    auto: true,
    source: "exam",
  }));

  const testFilter = { dueAt: { $ne: null, ...(from || to ? range : {}) } };
  if (!LEADER_ROLES.includes(req.user.role)) {
    testFilter.$or = [{ isPublished: true }];
    if (req.user.role === "teacher") testFilter.$or.push({ author: req.user._id });
  }
  if (["parent", "student"].includes(req.user.role)) {
    let students = [];
    if (req.user.role === "parent") {
      const guardian = await schoolGuardianModel.findOne({ user: req.user._id }).select("students");
      students = await schoolStudentModel.find({ _id: { $in: guardian?.students || [] } }).select("stage classroom");
    } else if (req.user.studentId) {
      students = await schoolStudentModel.find({ _id: req.user.studentId }).select("stage classroom");
    }
    testFilter.$and = [
      { $or: [{ stage: null }, { stage: { $in: students.map((s) => s.stage).filter(Boolean) } }] },
      { $or: [{ classroom: null }, { classroom: { $in: students.map((s) => s.classroom).filter(Boolean) } }] },
    ];
  }
  const tests = await schoolTestModel.find(testFilter)
    .populate("subject", "name nameAr nameEn")
    .populate("stage", "name")
    .populate("classroom", "name section")
    .sort({ dueAt: 1 }).limit(500);
  for (const test of tests) {
    events.push({
      _id: `auto-test-${test._id}`,
      title: test.title,
      titleAr: test.title,
      description: [test.subject?.name, test.stage?.name, test.classroom ? `${test.classroom.name} ${test.classroom.section || ""}`.trim() : ""].filter(Boolean).join(" · "),
      descriptionAr: [test.subject?.nameAr || test.subject?.name, test.stage?.name, test.classroom ? `${test.classroom.name} ${test.classroom.section || ""}`.trim() : ""].filter(Boolean).join(" · "),
      type: "test",
      startDate: test.dueAt,
      endDate: test.dueAt,
      allDay: true,
      academicYear: academicYearFor(new Date(test.dueAt)),
      auto: true,
      source: "test",
    });
  }
  return events;
}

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
    // ignore
  }
}

export const listCalendarEvents = async (req, res) => {
  try {
    const { type, from, to, academicYear, limit = 100 } = req.query || {};
    const filter = {};

    if (type) filter.type = type;
    if (academicYear) filter.academicYear = academicYear;
    const fromDate = from ? new Date(from) : null;
    const toDate = to ? new Date(to) : null;
    if ((fromDate && !Number.isFinite(fromDate.getTime())) || (toDate && !Number.isFinite(toDate.getTime()))) throw badRequest("Invalid calendar date range.");
    // Overlap, not just start-inside-range, so multi-day events show fully.
    if (toDate) filter.startDate = { $lte: toDate };
    if (fromDate) filter.endDate = { $gte: fromDate };

    const events = await schoolCalendarEventModel.find(filter)
      .populate("createdBy", "name email employeeId role")
      .populate("targetStages", "name code")
      .populate("targetClassrooms", "name section academicYear")
      .sort({ startDate: 1 })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 500));

    const auto = type && !["exam", "test"].includes(type) ? [] : await automaticEvents(req, fromDate, toDate);
    const merged = [...events.map((event) => event.toObject()), ...auto.filter((event) => !type || event.type === type)]
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
      .slice(0, Math.min(Math.max(Number(limit) || 100, 1), 500));
    return res.json({ events: merged });
  } catch (error) {
    return handleError(res, error, "Unable to load calendar events.");
  }
};

export const createCalendarEvent = async (req, res) => {
  try {
    const {
      title, titleAr, description, descriptionAr, type = "event",
      startDate, endDate, allDay = true, academicYear,
      targetStages = [], targetClassrooms = [], location = "",
    } = req.body || {};

    if (!title) throw badRequest("Event title is required.");
    const start = startDate ? new Date(startDate) : new Date();
    const end = endDate ? new Date(endDate) : start;
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) throw badRequest("Invalid event date.");
    if (end < start) throw badRequest("End date must be on or after the start date.");
    if (!["holiday", "exam", "event", "break", "parent_teacher", "sports", "other"].includes(type)) throw badRequest("Invalid event type.");

    const event = await schoolCalendarEventModel.create({
      title,
      titleAr: titleAr || "",
      description: description || "",
      descriptionAr: descriptionAr || "",
      type,
      startDate: start,
      endDate: end,
      allDay,
      academicYear: academicYear || academicYearFor(start),
      targetStages: targetStages.length ? targetStages : [],
      targetClassrooms: targetClassrooms.length ? targetClassrooms : [],
      createdBy: req.user._id,
      location: location || "",
    });

    await logAudit(req, "create", "CalendarEvent", event._id, event.toObject());
    await notifySchool({ type: "calendar", titleAr: `حدث في التقويم: ${event.titleAr || event.title}`, titleEn: `Calendar event: ${event.title}`, bodyAr: event.descriptionAr || event.description || "", bodyEn: event.description || "", audience: ["all"], createdBy: req.user._id });

    await event.populate("createdBy", "name email employeeId role");

    return res.status(201).json({ message: "Calendar event created.", event });
  } catch (error) {
    return handleError(res, error, "Unable to create calendar event.");
  }
};

export const updateCalendarEvent = async (req, res) => {
  try {
    const event = await schoolCalendarEventModel.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Calendar event not found." });
    if (String(event.createdBy) !== String(req.user._id) && !LEADER_ROLES.includes(req.user.role)) {
      return res.status(403).json({ message: "You can only edit your own calendar events." });
    }

    const allowed = ["title", "titleAr", "description", "descriptionAr", "type", "startDate", "endDate", "allDay", "academicYear", "targetStages", "targetClassrooms", "location"];
    const changes = {};
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        changes[field] = { before: event[field], after: req.body[field] };
        event[field] = req.body[field];
      }
    }

    if (event.startDate && event.endDate && new Date(event.endDate) < new Date(event.startDate)) {
      throw badRequest("End date must be after start date.");
    }

    await event.save();
    await logAudit(req, "update", "CalendarEvent", event._id, changes);

    await event.populate("createdBy", "name email employeeId role");

    return res.json({ message: "Calendar event updated.", event });
  } catch (error) {
    return handleError(res, error, "Unable to update calendar event.");
  }
};

export const deleteCalendarEvent = async (req, res) => {
  try {
    const event = await schoolCalendarEventModel.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: "Calendar event not found." });

    await logAudit(req, "delete", "CalendarEvent", event._id, event.toObject());

    return res.json({ message: "Calendar event deleted." });
  } catch (error) {
    return handleError(res, error, "Unable to delete calendar event.");
  }
};