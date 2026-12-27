import mongoose from "mongoose";
import { userModel } from "../../../models/user/user.model.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";
import { schoolSubjectModel } from "../../../models/school/schoolSubject.model.js";
import { teachingAssignmentModel } from "../../../models/school/teachingAssignment.model.js";
import { schoolTimetableModel } from "../../../models/school/schoolTimetable.model.js";
import { schoolExamModel } from "../../../models/school/schoolExam.model.js";
import { schoolMarkModel } from "../../../models/school/schoolMark.model.js";

const fail = (res, message, status = 400) => res.status(status).json({ message });
const isId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));
const elevated = (user) => ["admin", "school_admin", "vice_principal"].includes(user.role);

async function canTeach(user, classroom, subject) {
  if (elevated(user)) return true;
  return Boolean(await teachingAssignmentModel.exists({ teacher: user._id, classroom, subject }));
}

export const listTimetable = async (req, res) => {
  const filter = {};
  if (req.query.classroom && isId(req.query.classroom)) filter.classroom = req.query.classroom;
  if (req.query.academicYear) filter.academicYear = String(req.query.academicYear);
  if (req.query.dayOfWeek) filter.dayOfWeek = String(req.query.dayOfWeek);
  if (req.user.role === "teacher") filter.teacher = req.user._id;
  const entries = await schoolTimetableModel.find(filter).populate("classroom", "name section").populate("subject", "name code").populate("teacher", "name employeeId").sort({ dayOfWeek: 1, startTime: 1 }).limit(1000);
  return res.json({ entries });
};

export const createTimetableEntry = async (req, res) => {
  try {
    const { classroom, subject, teacher, academicYear, dayOfWeek, startTime, endTime, room } = req.body || {};
    if (![classroom, subject, teacher].every(isId) || !academicYear || !dayOfWeek || !startTime || !endTime) return fail(res, "Class, subject, teacher, year, day, and time are required.");
    if (endTime <= startTime) return fail(res, "Class end time must be after its start time.");
    const [classRecord, subjectRecord, teacherRecord] = await Promise.all([
      schoolClassModel.findById(classroom),
      schoolSubjectModel.findById(subject),
      userModel.findOne({ _id: teacher, role: "teacher" }),
    ]);
    if (!classRecord || !subjectRecord || !teacherRecord || classRecord.academicYear !== academicYear) return fail(res, "Check the selected class, subject, teacher, and academic year.");
    if (req.user.role === "teacher" && String(teacher) !== String(req.user._id)) return fail(res, "Teachers can only schedule their own lessons.", 403);
    if (req.user.role === "teacher" && !(await canTeach(req.user, classroom, subject))) return fail(res, "You are not assigned to teach this class and subject.", 403);
    const teacherOverlap = await schoolTimetableModel.exists({ teacher, academicYear, dayOfWeek, startTime: { $lt: endTime }, endTime: { $gt: startTime } });
    if (teacherOverlap) return fail(res, "This teacher already has a lesson during that time.", 409);
    const overlapping = await schoolTimetableModel.exists({
      classroom, academicYear, dayOfWeek,
      startTime: { $lt: endTime }, endTime: { $gt: startTime },
    });
    if (overlapping) return fail(res, "This class already has a lesson during that time.", 409);
    const entry = await schoolTimetableModel.create({ classroom, subject, teacher, academicYear, dayOfWeek, startTime, endTime, room });
    await entry.populate("classroom subject teacher");
    return res.status(201).json({ entry });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? "A timetable entry already exists." : "Unable to create timetable entry." });
  }
};

export const listExams = async (req, res) => {
  const filter = {};
  if (req.query.classroom && isId(req.query.classroom)) filter.classroom = req.query.classroom;
  if (req.query.academicYear) filter.academicYear = String(req.query.academicYear);
  if (req.user.role === "teacher" && !elevated(req.user)) {
    const assigned = await teachingAssignmentModel.find({ teacher: req.user._id }).distinct("classroom");
    filter.classroom = { $in: assigned };
  }
  if (req.user.role === "supervisor") filter.classroom = { $in: await schoolClassModel.find({ supervisor: req.user._id }).distinct("_id") };
  if (req.user.role === "floor_supervisor") filter.classroom = { $in: await schoolClassModel.find({ floorSupervisor: req.user._id }).distinct("_id") };
  const exams = await schoolExamModel.find(filter).populate("classroom", "name section").populate("subject", "name code").populate("createdBy", "name employeeId").sort({ examDate: 1 }).limit(1000);
  return res.json({ exams });
};

export const createExam = async (req, res) => {
  try {
    const { name, subject, classroom, academicYear, term, periodType = "term", periodLabel = "", termsPerYear = 3, examDate, maxMarks, assessmentComponents } = req.body || {};
    const safePeriodType = ["monthly", "term"].includes(periodType) ? periodType : "term";
    const normalizedComponents = {
      tasks: Number(assessmentComponents?.tasks ?? 10),
      reading: Number(assessmentComponents?.reading ?? 10),
      homework: Number(assessmentComponents?.homework ?? 10),
      participation: Number(assessmentComponents?.participation ?? 10),
      finalExam: Number(assessmentComponents?.finalExam ?? 60),
    };
    const componentTotal = Object.values(normalizedComponents).reduce((sum, value) => sum + value, 0);
    const resolvedTerm = String(term || periodLabel || "").trim();
    if (!name || !isId(subject) || !isId(classroom) || !academicYear || !resolvedTerm || !examDate || Math.abs(componentTotal - 100) > 0.001 || Object.values(normalizedComponents).some((value) => !Number.isFinite(value) || value < 0)) return fail(res, "Provide exam details and assessment maxima totaling exactly 100.");
    const classRecord = await schoolClassModel.findById(classroom);
    const subjectRecord = await schoolSubjectModel.findById(subject);
    if (!classRecord || !subjectRecord || classRecord.academicYear !== academicYear) return fail(res, "The selected class, subject, and year do not match.");
    if (!(await canTeach(req.user, classroom, subject))) return fail(res, "You are not assigned to teach this class and subject.", 403);
    const exam = await schoolExamModel.create({ name, subject, classroom, academicYear, term: resolvedTerm, periodType: safePeriodType, periodLabel: String(periodLabel || resolvedTerm).trim(), termsPerYear: Number(termsPerYear) === 2 ? 2 : 3, examDate, maxMarks: 100, assessmentComponents: normalizedComponents, createdBy: req.user._id });
    await exam.populate("classroom subject");
    return res.status(201).json({ exam });
  } catch (error) {
    return res.status(error.code === 11000 ? 409 : 500).json({ message: error.code === 11000 ? "This exam already exists." : "Unable to create exam." });
  }
};

function gradeFor(percentage) {
  if (percentage >= 90) return "A";
  if (percentage >= 80) return "B";
  if (percentage >= 70) return "C";
  if (percentage >= 60) return "D";
  if (percentage >= 50) return "E";
  return "F";
}

export const listMarks = async (req, res) => {
  const filter = {};
  if (req.query.exam && isId(req.query.exam)) filter.exam = req.query.exam;
  if (req.query.student && isId(req.query.student)) filter.student = req.query.student;
  if (req.user.role === "parent") {
    const { schoolGuardianModel } = await import("../../../models/school/schoolGuardian.model.js");
    const guardian = await schoolGuardianModel.findOne({ user: req.user._id });
    if (!guardian) return res.json({ marks: [] });
    filter.student = { $in: guardian.students };
  }
  if (req.user.role === "teacher") {
    const assignments = await teachingAssignmentModel.find({ teacher: req.user._id }).select("classroom subject");
    filter.exam = { $in: assignments.length ? await schoolExamModel.find({ $or: assignments.map((item) => ({ classroom: item.classroom, subject: item.subject })) }).distinct("_id") : [] };
  }
  if (["supervisor", "floor_supervisor"].includes(req.user.role)) {
    const classFilter = req.user.role === "supervisor" ? { supervisor: req.user._id } : { floorSupervisor: req.user._id };
    const classIds = await schoolClassModel.find(classFilter).distinct("_id");
    filter.exam = { $in: await schoolExamModel.find({ classroom: { $in: classIds } }).distinct("_id") };
  }
  const marks = await schoolMarkModel.find(filter).populate("exam", "name subject term examDate maxMarks").populate("student", "admissionNumber firstName lastName").populate("enteredBy", "name employeeId").sort({ createdAt: -1 }).limit(2000);
  return res.json({ marks });
};

export const saveMarks = async (req, res) => {
  try {
    const { exam: examId, marks } = req.body || {};
    if (!isId(examId) || !Array.isArray(marks) || marks.length === 0) return fail(res, "Exam and at least one student mark are required.");
    const exam = await schoolExamModel.findById(examId);
    if (!exam) return fail(res, "Exam not found.", 404);
    if (!(await canTeach(req.user, exam.classroom, exam.subject))) return fail(res, "You are not assigned to this exam.", 403);
    const studentIds = [...new Set(marks.map((row) => String(row.student || "")))];
    if (studentIds.some((id) => !isId(id))) return fail(res, "One or more student IDs are invalid.");
    const enrolled = await mongoose.model("SchoolStudent").find({ _id: { $in: studentIds }, classroom: exam.classroom, status: "active" }).select("_id");
    if (enrolled.length !== studentIds.length) return fail(res, "All students must be actively enrolled in the exam class.");
    const componentKeys = ["tasks", "reading", "homework", "participation", "finalExam"];
    const legacyMaximum = Number(exam.maxMarks || 100);
    const componentMaxima = exam.assessmentComponents?.toObject?.() || exam.assessmentComponents || {
      tasks: Math.round(legacyMaximum * 0.1), reading: Math.round(legacyMaximum * 0.1), homework: Math.round(legacyMaximum * 0.1),
      participation: Math.round(legacyMaximum * 0.1), finalExam: legacyMaximum - Math.round(legacyMaximum * 0.4),
    };
    const operations = marks.map((row) => {
      let score;
      let savedComponents;
      if (row.components && typeof row.components === "object") {
        savedComponents = {};
        for (const key of componentKeys) {
          const componentScore = Number(row.components[key] ?? 0);
          const maximum = Number(componentMaxima[key] ?? 0);
          if (!Number.isFinite(componentScore) || componentScore < 0 || componentScore > maximum) throw new Error(`Invalid ${key} score. It must be between zero and ${maximum}.`);
          savedComponents[key] = componentScore;
        }
        score = componentKeys.reduce((sum, key) => sum + savedComponents[key], 0);
      } else {
        score = Number(row.marks);
        if (!Number.isFinite(score) || score < 0 || score > exam.maxMarks) throw new Error("Marks must be between zero and the exam maximum.");
      }
      const percentage = Number((score / exam.maxMarks * 100).toFixed(2));
      const set = { marks: score, percentage, letterGrade: gradeFor(percentage), comments: String(row.comments || "").trim(), enteredBy: req.user._id };
      if (savedComponents) set.components = savedComponents;
      return { updateOne: { filter: { exam: exam._id, student: row.student }, update: { $set: set }, upsert: true } };
    });    await schoolMarkModel.bulkWrite(operations, { ordered: true });
    return res.json({ message: "Marks saved.", count: operations.length });
  } catch (error) {
    return fail(res, error.message || "Unable to save marks.", error.statusCode || 400);
  }
};




