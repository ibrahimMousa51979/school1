import mongoose from "mongoose";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { studentAttendanceModel } from "../../../models/school/studentAttendance.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolExamModel } from "../../../models/school/schoolExam.model.js";
import { schoolMarkModel } from "../../../models/school/schoolMark.model.js";
import { schoolInvoiceModel } from "../../../models/school/schoolInvoice.model.js";
import { feesSummaryByStudent } from "../../utils/studentFees.js";

async function getLinkedStudentIds(userId) {
  const guardian = await schoolGuardianModel.findOne({ user: userId }).select("students");
  return guardian?.students || [];
}

export const getParentChildren = async (req, res) => {
  const studentIds = await getLinkedStudentIds(req.user._id);
  const students = await schoolStudentModel.find({ _id: { $in: studentIds } })
    .select("admissionNumber firstName middleName lastName stage classroom academicYear status uniform")
    .populate("stage", "name")
    .populate("classroom", "name section academicYear")
    .sort({ lastName: 1, firstName: 1 }).lean();
  const fees = await feesSummaryByStudent(students.map((s) => s._id));
  for (const student of students) Object.assign(student, fees.get(String(student._id)));
  return res.json({ students });
};

export const getParentAttendance = async (req, res) => {
  const studentIds = await getLinkedStudentIds(req.user._id);
  const filter = { student: { $in: studentIds } };
  if (req.query.student && mongoose.Types.ObjectId.isValid(String(req.query.student))) {
    if (!studentIds.some((id) => String(id) === String(req.query.student))) return res.status(403).json({ message: "This student is not linked to your account." });
    filter.student = req.query.student;
  }
  if (req.query.from || req.query.to) {
    filter.date = {};
    if (req.query.from) filter.date.$gte = String(req.query.from);
    if (req.query.to) filter.date.$lte = String(req.query.to);
  }
  const records = await studentAttendanceModel.find(filter).populate("student", "admissionNumber firstName lastName").sort({ date: -1 }).limit(1000);
  return res.json({ records });
};

export const getParentMarks = async (req, res) => {
  const studentIds = await getLinkedStudentIds(req.user._id);
  const marks = await schoolMarkModel.find({ student: { $in: studentIds } })
    .populate({ path: "exam", populate: [{ path: "subject", select: "name" }, { path: "classroom", select: "name section" }] })
    .populate("student", "admissionNumber firstName lastName")
    .sort({ createdAt: -1 }).limit(1000);
  return res.json({ marks });
};

export const getParentInvoices = async (req, res) => {
  const studentIds = await getLinkedStudentIds(req.user._id);
  const invoices = await schoolInvoiceModel.find({ student: { $in: studentIds } })
    .populate("student", "admissionNumber firstName lastName")
    .sort({ dueDate: 1 }).limit(500);
  return res.json({ invoices });
};

