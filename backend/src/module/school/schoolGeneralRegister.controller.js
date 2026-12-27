import mongoose from "mongoose";
import { userModel } from "../../../models/user/user.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";
import { schoolStageModel } from "../../../models/school/schoolStage.model.js";
import { schoolSubjectModel } from "../../../models/school/schoolSubject.model.js";
import { teachingAssignmentModel } from "../../../models/school/teachingAssignment.model.js";
import { schoolExamModel } from "../../../models/school/schoolExam.model.js";
import { schoolMarkModel } from "../../../models/school/schoolMark.model.js";

// Whole-school register (سجل المدرسة العام): every enrolled student, teacher
// and manager/principal in one private register. Route restricts it to
// admin / school_admin / vice_principal (school administration only).
// Grades register (سجل الدرجات): leadership sees all; teachers only their
// assigned class+subject; supervisors only their classes. Parents keep using
// the parent portal for their own children.
const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));
const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LEADERSHIP = ["admin", "school_admin", "vice_principal"];
const MANAGER_ROLES = ["admin", "school_admin", "vice_principal", "manager",
  "supervisor", "floor_supervisor", "transport_manager", "accounting_manager", "hr"];
const studentName = (s) => `${s.firstName || ""} ${s.middleName || ""} ${s.lastName || ""}`.replace(/\s+/g, " ").trim();

async function registerMeta() {
  const [stages, classes, subjects, studentYears, assignmentYears, examYears, departments] = await Promise.all([
    schoolStageModel.find({ active: true }).sort({ order: 1 }).lean(),
    schoolClassModel.find({ active: true }).populate("stage", "name code").sort({ name: 1, section: 1 }).limit(1000).lean(),
    schoolSubjectModel.find({ active: true }).sort({ name: 1 }).limit(500).lean(),
    schoolStudentModel.distinct("academicYear"),
    teachingAssignmentModel.distinct("academicYear"),
    schoolExamModel.distinct("academicYear"),
    userModel.distinct("department", { department: { $nin: [null, ""] } }),
  ]);
  const years = [...new Set([...studentYears, ...assignmentYears, ...examYears].filter(Boolean))].sort().reverse();
  return { stages, classes, subjects, years, departments: departments.filter(Boolean).sort() };
}

export async function getGeneralRegister(req, res) {
  const type = ["student", "teacher", "manager"].includes(req.query.type) ? req.query.type : "";
  const q = String(req.query.q || "").trim().slice(0, 80);
  const academicYear = String(req.query.academicYear || "").trim().slice(0, 20);
  const department = String(req.query.department || "").trim().slice(0, 80);
  const stage = isId(req.query.stage) ? req.query.stage : "";
  const classroom = isId(req.query.classroom) ? req.query.classroom : "";
  const subject = isId(req.query.subject) ? req.query.subject : "";
  const pattern = q ? new RegExp(escapeRegex(q), "i") : null;

  // Teaching assignments drive the subject / stage / class / year matching
  // for teachers, and the subject matching for students (via their class).
  const assignmentFilter = {};
  if (academicYear) assignmentFilter.academicYear = academicYear;
  if (subject) assignmentFilter.subject = subject;
  if (classroom) assignmentFilter.classroom = classroom;
  const assignments = await teachingAssignmentModel.find(assignmentFilter)
    .populate("subject", "name nameAr nameEn code")
    .populate({ path: "classroom", select: "name section stage", populate: { path: "stage", select: "name code" } })
    .limit(5000).lean();
  const assignmentsByTeacher = new Map();
  const subjectsByClass = new Map();
  for (const a of assignments) {
    const teacherId = String(a.teacher);
    if (!assignmentsByTeacher.has(teacherId)) assignmentsByTeacher.set(teacherId, []);
    assignmentsByTeacher.get(teacherId).push(a);
    const classId = String(a.classroom?._id || a.classroom);
    if (!subjectsByClass.has(classId)) subjectsByClass.set(classId, new Map());
    if (a.subject) subjectsByClass.get(classId).set(String(a.subject._id), a.subject);
  }
  const stageClassIds = stage
    ? new Set((await schoolClassModel.find({ stage }).select("_id").lean()).map((c) => String(c._id)))
    : null;

  const rows = [];

  if (!type || type === "student") {
    if (!department) { // students have no department
      const filter = {};
      if (academicYear) filter.academicYear = academicYear;
      if (stage) filter.stage = stage;
      if (classroom) filter.classroom = classroom;
      if (subject) filter.classroom = { $in: [...subjectsByClass.keys()] };
      if (pattern) filter.$or = [{ firstName: pattern }, { middleName: pattern }, { lastName: pattern }, { admissionNumber: pattern }];
      const students = await schoolStudentModel.find(filter)
        .populate("stage", "name code").populate("classroom", "name section")
        .sort({ firstName: 1, lastName: 1 }).limit(5000).lean();
      for (const s of students) {
        rows.push({
          type: "student", id: String(s._id), name: studentName(s), code: s.admissionNumber,
          role: "student", jobTitle: "", department: "", status: s.status,
          stage: s.stage || null, classroom: s.classroom || null,
          academicYear: s.academicYear, subjects: [...(subjectsByClass.get(String(s.classroom?._id || s.classroom))?.values() || [])],
          phone: "", email: "", date: s.enrolledAt || s.createdAt,
        });
      }
    }
  }

  const staffTypes = [];
  if (!type || type === "teacher") staffTypes.push("teacher");
  if (!type || type === "manager") staffTypes.push("manager");
  for (const staffType of staffTypes) {
    const roles = staffType === "teacher" ? ["teacher"] : MANAGER_ROLES;
    const filter = { role: { $in: roles } };
    if (department) filter.department = department;
    if (pattern) filter.$or = [{ name: pattern }, { employeeId: pattern }, { jobTitle: pattern }, { department: pattern }];
    const staff = await userModel.find(filter)
      .select("name employeeId role jobTitle department specialties phone email hireDate createdAt")
      .sort({ name: 1 }).limit(2000).lean();
    for (const u of staff) {
      const own = assignmentsByTeacher.get(String(u._id)) || [];
      // Subject / stage / class / year filters match staff through their
      // teaching assignments; managers without assignments only appear
      // when no such filter is set (year alone does not hide managers,
      // who serve the whole school every year).
      if (subject && !own.length) continue;
      if (classroom && !own.some((a) => String(a.classroom?._id || a.classroom) === String(classroom))) continue;
      if (stageClassIds && !own.some((a) => stageClassIds.has(String(a.classroom?._id || a.classroom)))) continue;
      if (academicYear && staffType === "teacher" && !own.length) continue;
      const subjectMap = new Map();
      const classMap = new Map();
      for (const a of own) {
        if (a.subject) subjectMap.set(String(a.subject._id), a.subject);
        if (a.classroom) classMap.set(String(a.classroom._id), a.classroom);
      }
      const firstClass = [...classMap.values()][0] || null;
      rows.push({
        type: staffType, id: String(u._id), name: u.name, code: u.employeeId,
        role: u.role, jobTitle: u.jobTitle || "", department: u.department || "",
        specialties: u.specialties || [], status: "active",
        stage: firstClass?.stage || null,
        classrooms: [...classMap.values()],
        classroom: firstClass,
        academicYear: academicYear || [...new Set(own.map((a) => a.academicYear))].join(", "),
        subjects: [...subjectMap.values()],
        phone: u.phone || "", email: u.email || "", date: u.hireDate || u.createdAt,
      });
    }
  }

  const order = { manager: 0, teacher: 1, student: 2 };
  rows.sort((a, b) => order[a.type] - order[b.type] || a.name.localeCompare(b.name));
  const totals = {
    total: rows.length,
    students: rows.filter((r) => r.type === "student").length,
    teachers: rows.filter((r) => r.type === "teacher").length,
    managers: rows.filter((r) => r.type === "manager").length,
  };
  return res.json({ rows, totals, ...(await registerMeta()) });
}

export async function getGradesRegister(req, res) {
  const q = String(req.query.q || "").trim().slice(0, 80);
  const academicYear = String(req.query.academicYear || "").trim().slice(0, 20);
  const term = String(req.query.term || "").trim().slice(0, 80);
  const stage = isId(req.query.stage) ? req.query.stage : "";
  const classroom = isId(req.query.classroom) ? req.query.classroom : "";
  const subject = isId(req.query.subject) ? req.query.subject : "";
  const student = isId(req.query.student) ? req.query.student : "";
  const role = req.user.role;

  const examFilter = {};
  if (academicYear) examFilter.academicYear = academicYear;
  if (term) examFilter.$or = [{ term }, { periodLabel: term }];
  if (subject) examFilter.subject = subject;
  if (classroom) examFilter.classroom = classroom;
  if (stage && !classroom) {
    const classIds = await schoolClassModel.find({ stage }).distinct("_id");
    examFilter.classroom = { $in: classIds };
  }
  // Scope: teachers only their assigned class+subject pairs, supervisors
  // only their classes; leadership unrestricted.
  if (role === "teacher") {
    const assigned = await teachingAssignmentModel.find({ teacher: req.user._id }).select("classroom subject").lean();
    if (!assigned.length) return res.json({ rows: [], totals: { total: 0, average: null, passed: 0, failed: 0 }, terms: [], ...(await registerMeta()) });
    examFilter.$and = [{ $or: assigned.map((a) => ({ classroom: a.classroom, subject: a.subject })) }];
  } else if (["supervisor", "floor_supervisor"].includes(role)) {
    const classFilter = role === "supervisor" ? { supervisor: req.user._id } : { floorSupervisor: req.user._id };
    const classIds = await schoolClassModel.find(classFilter).distinct("_id");
    examFilter.$and = [{ classroom: { $in: classIds } }];
  } else if (!LEADERSHIP.includes(role)) {
    return res.status(403).json({ message: "You do not have access to the grades register." });
  }

  const exams = await schoolExamModel.find(examFilter)
    .populate("subject", "name nameAr nameEn code")
    .populate({ path: "classroom", select: "name section stage", populate: { path: "stage", select: "name code" } })
    .sort({ examDate: 1 }).limit(2000).lean();
  const examById = new Map(exams.map((e) => [String(e._id), e]));

  const markFilter = { exam: { $in: exams.map((e) => e._id) } };
  if (student) markFilter.student = student;
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    const matched = await schoolStudentModel.find({
      $or: [{ firstName: pattern }, { middleName: pattern }, { lastName: pattern }, { admissionNumber: pattern }],
    }).select("_id").limit(1000).lean();
    markFilter.student = { $in: matched.map((s) => s._id) };
    if (student) markFilter.student = matched.some((s) => String(s._id) === String(student)) ? student : { $in: [] };
  }
  const marks = exams.length ? await schoolMarkModel.find(markFilter)
    .populate("student", "firstName middleName lastName admissionNumber stage classroom")
    .populate("enteredBy", "name employeeId")
    .limit(10000).lean() : [];

  const rows = marks.filter((m) => m.student && examById.has(String(m.exam))).map((m) => {
    const exam = examById.get(String(m.exam));
    return {
      id: String(m._id),
      student: { id: String(m.student._id), name: studentName(m.student), admissionNumber: m.student.admissionNumber },
      stage: exam.classroom?.stage || null,
      classroom: exam.classroom ? { _id: exam.classroom._id, name: exam.classroom.name, section: exam.classroom.section } : null,
      subject: exam.subject || null,
      exam: { id: String(exam._id), name: exam.name, term: exam.term, periodLabel: exam.periodLabel || exam.term,
        periodType: exam.periodType, academicYear: exam.academicYear, examDate: exam.examDate, maxMarks: exam.maxMarks },
      marks: m.marks, percentage: m.percentage, letterGrade: m.letterGrade,
      components: m.components || null, comments: m.comments || "",
      enteredBy: m.enteredBy?.name || "",
    };
  }).sort((a, b) => a.student.name.localeCompare(b.student.name)
    || String(a.subject?.name || "").localeCompare(String(b.subject?.name || ""))
    || new Date(a.exam.examDate) - new Date(b.exam.examDate));

  const percentages = rows.map((r) => Number(r.percentage)).filter(Number.isFinite);
  const totals = {
    total: rows.length,
    students: new Set(rows.map((r) => r.student.id)).size,
    average: percentages.length ? Number((percentages.reduce((s, v) => s + v, 0) / percentages.length).toFixed(2)) : null,
    passed: percentages.filter((v) => v >= 50).length,
    failed: percentages.filter((v) => v < 50).length,
  };
  const terms = [...new Set(exams.map((e) => e.periodLabel || e.term).filter(Boolean))].sort();
  return res.json({ rows, totals, terms, ...(await registerMeta()) });
}
