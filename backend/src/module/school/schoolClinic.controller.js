import mongoose from "mongoose";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolClinicVisitModel } from "../../../models/school/schoolClinicVisit.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";

// Clinic patient visit register (سجل المرضى): list + search by student
// name/admission number, date range, and time of day.
const fields = "firstName middleName lastName admissionNumber classroom";
const populateStudent = { path: "student", select: fields, populate: { path: "classroom", select: "name section" } };
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function parseDate(value, endOfDay) {
  if (!value) return null;
  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
function parseTimeMinutes(value) {
  if (!value) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
}

export async function getClinicData(req, res) {
  const q = String(req.query.q || "").trim().slice(0, 80);
  const from = parseDate(req.query.from, false);
  const to = parseDate(req.query.to, true);
  const timeFrom = parseTimeMinutes(req.query.timeFrom);
  const timeTo = parseTimeMinutes(req.query.timeTo);
  if (from === undefined || to === undefined || timeFrom === undefined || timeTo === undefined) {
    return res.status(400).json({ message: "Invalid search date or time." });
  }
  if (from && to && from > to) return res.status(400).json({ message: "Start date must be before end date." });
  if (timeFrom !== null && timeTo !== null && timeFrom > timeTo) {
    return res.status(400).json({ message: "Start time must be before end time." });
  }
  // Client timezone offset (minutes, as Date.getTimezoneOffset) so the
  // time-of-day filter matches the clock the nurse sees.
  const tzOffset = Math.max(-840, Math.min(840, Number(req.query.tzOffset) || 0));

  const filter = {};
  if (from || to) {
    filter.visitAt = {};
    if (from) filter.visitAt.$gte = from;
    if (to) filter.visitAt.$lte = to;
  } else if (!q && timeFrom === null && timeTo === null) {
    filter.visitAt = { $gte: new Date(Date.now() - 90 * 86400000) };
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    const matching = await schoolStudentModel.find({
      $or: [{ firstName: pattern }, { middleName: pattern }, { lastName: pattern }, { admissionNumber: pattern }],
    }).select("_id").limit(500).lean();
    filter.student = { $in: matching.map((s) => s._id) };
  }

  const [students, rawVisits] = await Promise.all([
    schoolStudentModel.find({ status: "active" }).select(fields).populate("classroom", "name section").sort({ firstName: 1 }).limit(3000).lean(),
    schoolClinicVisitModel.find(filter).populate(populateStudent).populate("attendedBy", "name employeeId").sort({ visitAt: -1 }).limit(1000).lean(),
  ]);

  const visits = rawVisits.filter((visit) => {
    if (timeFrom === null && timeTo === null) return true;
    const local = new Date(new Date(visit.visitAt).getTime() - tzOffset * 60000);
    const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
    return (timeFrom === null || minutes >= timeFrom) && (timeTo === null || minutes <= timeTo);
  });

  return res.json({ students, visits, total: visits.length });
}

export async function recordClinicVisit(req, res) {
  const { student, reason, actionTaken = "", guardianContacted = false, disposition, visitAt } = req.body || {};
  if (!mongoose.Types.ObjectId.isValid(String(student || ""))) {
    return res.status(400).json({ message: "Select a student from the list." });
  }
  if (String(reason || "").trim().length < 2 || String(reason).trim().length > 250) {
    return res.status(400).json({ message: "Write the reason for the visit briefly (up to 250 characters)." });
  }
  if (String(actionTaken).trim().length > 250) {
    return res.status(400).json({ message: "Treatment/action note is too long (up to 250 characters)." });
  }
  if (!["returned_to_class", "sent_home", "referred_for_help"].includes(disposition)) {
    return res.status(400).json({ message: "Select the visit outcome." });
  }
  let when = new Date();
  if (visitAt) {
    when = new Date(visitAt);
    if (Number.isNaN(when.getTime())) return res.status(400).json({ message: "Visit date/time is invalid." });
    if (when.getTime() > Date.now() + 86400000) return res.status(400).json({ message: "Visit date/time cannot be in the future." });
  }
  if (!(await schoolStudentModel.exists({ _id: student, status: "active" }))) {
    return res.status(404).json({ message: "Student not found or not active." });
  }
  const visit = await schoolClinicVisitModel.create({
    student,
    attendedBy: req.user._id,
    visitAt: when,
    reason: String(reason).trim(),
    actionTaken: String(actionTaken).trim(),
    guardianContacted: guardianContacted === true || guardianContacted === "true",
    disposition,
  });
  await visit.populate(populateStudent);
  await visit.populate("attendedBy", "name employeeId");
  return res.status(201).json({ visit });
}

// Parents may see clinic visits of their own children only.
export async function getParentClinicVisits(req, res) {
  const guardian = await schoolGuardianModel.findOne({ user: req.user._id || req.user.id }).select("students").lean();
  const visits = await schoolClinicVisitModel.find({ student: { $in: guardian?.students || [] } })
    .populate(populateStudent).populate("attendedBy", "name").sort({ visitAt: -1 }).limit(200).lean();
  return res.json({ visits });
}
