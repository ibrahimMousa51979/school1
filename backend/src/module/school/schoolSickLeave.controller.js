import mongoose from "mongoose";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";
import { schoolStageModel } from "../../../models/school/schoolStage.model.js";
import { schoolClinicVisitModel } from "../../../models/school/schoolClinicVisit.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { schoolSickLeaveModel } from "../../../models/school/schoolSickLeave.model.js";
import { userModel } from "../../../models/user/user.model.js";

// Sick leave certificates + register (إجازات مرضية) for students and staff.
// Issue/cancel: nurse or school leadership (route-level). Teachers and
// supervisors may view the student register only; staff sick leave stays
// with nursing/management. Parents see their own children's certificates.
const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));
const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const STAFF_ROLES = ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor",
  "transport_manager", "bus_supervisor", "driver", "accountant", "accounting_manager", "receptionist",
  "security", "cleaner", "nurse", "employee", "manager", "hr"];
const populateLeave = [
  { path: "student", select: "firstName middleName lastName admissionNumber classroom stage",
    populate: [{ path: "classroom", select: "name section" }, { path: "stage", select: "name code" }] },
  { path: "staff", select: "name employeeId role jobTitle department" },
  { path: "stage", select: "name code" },
  { path: "classroom", select: "name section" },
  { path: "issuedBy", select: "name employeeId role" },
];
const canSeeStaffLeaves = (role) => ["admin", "school_admin", "vice_principal", "nurse"].includes(role);

export async function getSickLeaves(req, res) {
  const { personType, stage, classroom, from, to, status } = req.query;
  const q = String(req.query.q || "").trim().slice(0, 80);
  for (const d of [from, to]) if (d && !dateRe.test(d)) return res.status(400).json({ message: "Invalid date filter." });
  if (from && to && from > to) return res.status(400).json({ message: "Start date must be before end date." });

  const filter = {};
  if (["student", "staff"].includes(personType)) filter.personType = personType;
  if (!canSeeStaffLeaves(req.user.role)) filter.personType = "student";
  if (isId(stage)) filter.stage = stage;
  if (isId(classroom)) filter.classroom = classroom;
  if (["active", "cancelled"].includes(status)) filter.status = status;
  // Overlap with the requested period.
  if (to) filter.fromDate = { $lte: to };
  if (from) filter.toDate = { $gte: from };
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    const [students, staff] = await Promise.all([
      schoolStudentModel.find({ $or: [{ firstName: pattern }, { middleName: pattern }, { lastName: pattern }, { admissionNumber: pattern }] }).select("_id").limit(500).lean(),
      canSeeStaffLeaves(req.user.role)
        ? userModel.find({ role: { $in: STAFF_ROLES }, $or: [{ name: pattern }, { employeeId: pattern }] }).select("_id").limit(500).lean()
        : Promise.resolve([]),
    ]);
    filter.$or = [
      { student: { $in: students.map((s) => s._id) } },
      { staff: { $in: staff.map((s) => s._id) } },
      { certificateNumber: pattern },
    ];
  }

  const issuer = canSeeStaffLeaves(req.user.role);
  const [leaves, students, staff, stages, classes] = await Promise.all([
    schoolSickLeaveModel.find(filter).populate(populateLeave).sort({ fromDate: -1, createdAt: -1 }).limit(1000).lean(),
    issuer ? schoolStudentModel.find({ status: "active" }).select("firstName middleName lastName admissionNumber classroom stage")
      .populate("classroom", "name section").populate("stage", "name code").sort({ firstName: 1 }).limit(3000).lean() : Promise.resolve([]),
    issuer ? userModel.find({ role: { $in: STAFF_ROLES } }).select("name employeeId role jobTitle department").sort({ name: 1 }).limit(1000).lean() : Promise.resolve([]),
    schoolStageModel.find({ active: true }).sort({ order: 1 }).lean(),
    schoolClassModel.find({ active: true }).populate("stage", "name code").sort({ name: 1, section: 1 }).limit(1000).lean(),
  ]);
  return res.json({ leaves, students, staff, stages, classes, total: leaves.length, canIssue: issuer });
}

export async function createSickLeave(req, res) {
  const { personType, student, staff, clinicVisit, fromDate, toDate, reason, diagnosis = "", notes = "" } = req.body || {};
  if (!["student", "staff"].includes(personType)) return res.status(400).json({ message: "Select student or staff member." });
  if (!dateRe.test(String(fromDate || "")) || !dateRe.test(String(toDate || ""))) {
    return res.status(400).json({ message: "Sick leave start and end dates are required." });
  }
  if (fromDate > toDate) return res.status(400).json({ message: "Start date must be before end date." });
  const days = (Date.parse(toDate) - Date.parse(fromDate)) / 86400000 + 1;
  if (days > 90) return res.status(400).json({ message: "Sick leave cannot exceed 90 days in one certificate." });
  if (String(reason || "").trim().length < 2 || String(reason).trim().length > 250) {
    return res.status(400).json({ message: "Write the reason briefly (up to 250 characters)." });
  }
  if (String(diagnosis).trim().length > 250 || String(notes).trim().length > 500) {
    return res.status(400).json({ message: "Diagnosis or notes are too long." });
  }

  const doc = { personType, fromDate, toDate, reason: String(reason).trim(),
    diagnosis: String(diagnosis).trim(), notes: String(notes).trim(), issuedBy: req.user._id };
  if (personType === "student") {
    if (!isId(student)) return res.status(400).json({ message: "Select a student from the list." });
    const record = await schoolStudentModel.findOne({ _id: student, status: "active" }).select("stage classroom").lean();
    if (!record) return res.status(404).json({ message: "Student not found or not active." });
    doc.student = student; doc.stage = record.stage; doc.classroom = record.classroom;
    if (isId(clinicVisit)) {
      const visit = await schoolClinicVisitModel.findOne({ _id: clinicVisit, student }).select("_id").lean();
      if (visit) doc.clinicVisit = visit._id;
    }
  } else {
    if (!isId(staff)) return res.status(400).json({ message: "Select a staff member from the list." });
    const record = await userModel.findOne({ _id: staff, role: { $in: STAFF_ROLES } }).select("_id").lean();
    if (!record) return res.status(404).json({ message: "Staff member not found." });
    doc.staff = staff;
  }

  // Certificate number: SL-YYYY-NNNNNN (retry once on a rare collision).
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const count = await schoolSickLeaveModel.countDocuments();
    doc.certificateNumber = `SL-${new Date().getFullYear()}-${String(count + 1 + attempt).padStart(6, "0")}`;
    try {
      const leave = await schoolSickLeaveModel.create(doc);
      await leave.populate(populateLeave);
      return res.status(201).json({ leave });
    } catch (error) {
      if (error?.code !== 11000 || attempt === 2) throw error;
    }
  }
  return res.status(500).json({ message: "Unable to issue the sick leave certificate." });
}

export async function cancelSickLeave(req, res) {
  if (!isId(req.params.id)) return res.status(400).json({ message: "Invalid sick leave id." });
  const leave = await schoolSickLeaveModel.findByIdAndUpdate(req.params.id,
    { status: "cancelled", cancelledBy: req.user._id, cancelledAt: new Date() }, { new: true })
    .populate(populateLeave);
  if (!leave) return res.status(404).json({ message: "Sick leave not found." });
  return res.json({ leave });
}

// Parents may see/print sick leave certificates of their own children only.
export async function getParentSickLeaves(req, res) {
  const guardian = await schoolGuardianModel.findOne({ user: req.user._id || req.user.id }).select("students").lean();
  const leaves = await schoolSickLeaveModel.find({ personType: "student", student: { $in: guardian?.students || [] } })
    .populate(populateLeave).sort({ fromDate: -1 }).limit(200).lean();
  return res.json({ leaves });
}
