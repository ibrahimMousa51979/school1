import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { userModel } from "../../../models/user/user.model.js";
import { schoolStageModel } from "../../../models/school/schoolStage.model.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";
import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { schoolSubjectModel } from "../../../models/school/schoolSubject.model.js";
import { teachingAssignmentModel } from "../../../models/school/teachingAssignment.model.js";
import { generateSchoolId } from "../../utils/schoolIds.js";
import { schoolInvoiceModel } from "../../../models/school/schoolInvoice.model.js";
import { schoolFinanceTransactionModel } from "../../../models/school/schoolFinanceTransaction.model.js";
import { schoolBusModel } from "../../../models/school/schoolBus.model.js";
import { schoolBusRouteModel } from "../../../models/school/schoolBusRoute.model.js";
import { studentTransportModel } from "../../../models/school/studentTransport.model.js";
import { schoolVisitorModel } from "../../../models/school/schoolVisitor.model.js";
import { feesSummaryByStudent } from "../../utils/studentFees.js";

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function handleError(res, error, fallback) {
  if (error?.code === 11000) return res.status(409).json({ message: "A record with the same unique value already exists." });
  return res.status(error.statusCode || 500).json({ message: error.statusCode ? error.message : fallback });
}

function validId(value) {
  return mongoose.Types.ObjectId.isValid(String(value || ""));
}

export const getDashboard = async (_req, res) => {
  try {
    const [stages, classes, students, guardians, teachers, supervisors, subjects, buses, visitorsInside, unpaidInvoices] = await Promise.all([
      schoolStageModel.countDocuments({ active: true }),
      schoolClassModel.countDocuments({ active: true }),
      schoolStudentModel.countDocuments({ status: "active" }),
      schoolGuardianModel.countDocuments(),
      userModel.countDocuments({ role: "teacher" }),
      userModel.countDocuments({ role: "supervisor" }),
      schoolSubjectModel.countDocuments({ active: true }),
      schoolBusModel.countDocuments({ active: true }),
      schoolVisitorModel.countDocuments({ status: "inside" }),
      schoolInvoiceModel.countDocuments({ status: { $in: ["unpaid", "part_paid"] } }),
    ]);
    return res.json({ stages, classes, students, guardians, teachers, supervisors, subjects, buses, visitorsInside, unpaidInvoices });
  } catch (error) {
    return handleError(res, error, "Unable to load the school dashboard.");
  }
};

export const listStages = async (_req, res) => res.json({ stages: await schoolStageModel.find().sort({ order: 1 }) });
export const createStage = async (req, res) => {
  try {
    const { name, code, order, description } = req.body || {};
    if (!name || !code || !Number.isInteger(Number(order)) || Number(order) < 1) throw badRequest("Stage name, code, and positive order are required.");
    const stage = await schoolStageModel.create({ name, code, order: Number(order), description });
    return res.status(201).json({ message: "School stage created.", stage });
  } catch (error) {
    return handleError(res, error, "Unable to create school stage.");
  }
};

export const updateStage = async (req, res) => {
  try {
    const allowed = ["name", "code", "order", "description", "active"];
    const updates = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
    const stage = await schoolStageModel.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!stage) return res.status(404).json({ message: "Stage not found." });
    return res.json({ stage });
  } catch (error) {
    return handleError(res, error, "Unable to update school stage.");
  }
};

export const listClasses = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "teacher") {
      const assigned = await teachingAssignmentModel.find({ teacher: req.user._id }).distinct("classroom");
      filter._id = { $in: assigned };
    } else if (req.user.role === "supervisor") filter.supervisor = req.user._id;
    else if (req.user.role === "floor_supervisor") filter.floorSupervisor = req.user._id;
    if (req.query.stage && validId(req.query.stage)) filter.stage = req.query.stage;
    if (req.query.academicYear) filter.academicYear = String(req.query.academicYear);
    const classes = await schoolClassModel.find(filter).populate("stage", "name code order").populate("classTeacher", "name employeeId").populate("supervisor", "name employeeId").populate("floorSupervisor", "name employeeId").sort({ academicYear: -1, name: 1, section: 1 });
    return res.json({ classes });
  } catch (error) {
    return handleError(res, error, "Unable to list classes.");
  }
};

export const createClass = async (req, res) => {
  try {
    const { name, section = "A", stage, academicYear, room = "", capacity = 30, classTeacher, supervisor, floorSupervisor } = req.body || {};
    if (!name || !validId(stage) || !academicYear) throw badRequest("Class name, a valid stage, and academic year are required.");
    const stageRecord = await schoolStageModel.findById(stage);
    if (!stageRecord || !stageRecord.active) throw badRequest("Choose an active school stage.");
    const roomCapacity = Number(capacity);
    if (!Number.isInteger(roomCapacity) || roomCapacity < 1) throw badRequest("Class capacity must be a positive whole number.");
    if (classTeacher) {
      const teacher = await userModel.findOne({ _id: classTeacher, role: "teacher" });
      if (!teacher) throw badRequest("Class teacher must be an active teacher account.");
    }
    if (supervisor) {
      const supervisorRecord = await userModel.findOne({ _id: supervisor, role: "supervisor" });
      if (!supervisorRecord) throw badRequest("Class supervisor must be a supervisor account.");
    }
    if (floorSupervisor && !await userModel.exists({ _id: floorSupervisor, role: "floor_supervisor" })) throw badRequest("Floor supervisor must have a floor supervisor account.");
    const classroom = await schoolClassModel.create({ name, section, stage, academicYear, room, capacity: roomCapacity, classTeacher: classTeacher || null, supervisor: supervisor || null, floorSupervisor: floorSupervisor || null });
    return res.status(201).json({ message: "Class created.", classroom });
  } catch (error) {
    return handleError(res, error, "Unable to create class.");
  }
};

export const updateClass = async (req, res) => {
  try {
    const classroom = await schoolClassModel.findById(req.params.id);
    if (!classroom) return res.status(404).json({ message: "Class not found." });
    const allowed = ["name", "section", "academicYear", "room", "capacity", "classTeacher", "supervisor", "floorSupervisor", "active"];
    const updates = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
    if (updates.capacity !== undefined) {
      updates.capacity = Number(updates.capacity);
      if (!Number.isInteger(updates.capacity) || updates.capacity < 1) throw badRequest("Class capacity must be a positive whole number.");
      const enrolled = await schoolStudentModel.countDocuments({ classroom: classroom._id, status: "active" });
      if (updates.capacity < enrolled) throw badRequest("Capacity cannot be lower than the number of active students.");
    }
    if (updates.classTeacher) {
      const teacher = await userModel.findOne({ _id: updates.classTeacher, role: "teacher" });
      if (!teacher) throw badRequest("Class teacher must be a teacher account.");
    }
    if (updates.supervisor) {
      const supervisor = await userModel.findOne({ _id: updates.supervisor, role: "supervisor" });
      if (!supervisor) throw badRequest("Class supervisor must be a supervisor account.");
    }
    if (updates.floorSupervisor && !await userModel.exists({ _id: updates.floorSupervisor, role: "floor_supervisor" })) throw badRequest("Floor supervisor must have a floor supervisor account.");
    Object.assign(classroom, updates);
    await classroom.save();
    await classroom.populate("stage", "name code");
    await classroom.populate("classTeacher", "name employeeId");
    await classroom.populate("supervisor", "name employeeId");
    await classroom.populate("floorSupervisor", "name employeeId");
    return res.json({ classroom });
  } catch (error) {
    return handleError(res, error, "Unable to update class.");
  }
};

function cleanUniform(value) {
  if (!value || typeof value !== "object") return undefined;
  const received = value.received === true || value.received === "true";
  const receivedAt = received ? (value.receivedAt ? new Date(value.receivedAt) : new Date()) : null;
  if (receivedAt && !Number.isFinite(receivedAt.getTime())) throw badRequest("Enter a valid uniform received date.");
  return { received, receivedAt, size: String(value.size || "").trim(), notes: String(value.notes || "").trim() };
}

export const updateStudentUniform = async (req, res) => {
  try {
    if (!validId(req.params.id)) throw badRequest("Invalid student ID.");
    const student = await schoolStudentModel.findById(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found." });
    const uniform = cleanUniform(req.body || {});
    if (!uniform) throw badRequest("Uniform details are required.");
    if (!uniform.size && student.uniform?.size) uniform.size = student.uniform.size;
    student.uniform = uniform;
    await student.save();
    return res.json({ message: uniform.received ? "Uniform marked as received." : "Uniform marked as not received.", student });
  } catch (error) {
    return handleError(res, error, "Unable to update uniform status.");
  }
};

export const listStudents = async (req, res) => {
  try {
    const filter = {};
    for (const field of ["status", "academicYear"]) if (req.query[field]) filter[field] = String(req.query[field]);
    for (const field of ["classroom", "stage"]) if (req.query[field] && validId(req.query[field])) filter[field] = req.query[field];
    if (["teacher", "supervisor", "floor_supervisor"].includes(req.user.role)) {
      const classFilter = req.user.role === "teacher"
        ? { _id: { $in: await teachingAssignmentModel.find({ teacher: req.user._id }).distinct("classroom") } }
        : req.user.role === "supervisor" ? { supervisor: req.user._id } : { floorSupervisor: req.user._id };
      const allowedClasses = await schoolClassModel.find(classFilter).distinct("_id");
      filter.classroom = { $in: allowedClasses };
    }
    if (req.query.search) {
      const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ admissionNumber: new RegExp(escaped, "i") }, { firstName: new RegExp(escaped, "i") }, { lastName: new RegExp(escaped, "i") }];
    }
    const students = await schoolStudentModel.find(filter).select("admissionNumber firstName lastName stage classroom academicYear status enrolledAt uniform").populate("stage", "name code").populate("classroom", "name section academicYear").sort({ lastName: 1, firstName: 1 }).limit(1000).lean();
    // Fees are financial data: only leadership/accounting see the summary.
    if (["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"].includes(req.user.role)) {
      const fees = await feesSummaryByStudent(students.map((s) => s._id));
      for (const student of students) Object.assign(student, fees.get(String(student._id)));
    }
    return res.json({ count: students.length, students });
  } catch (error) {
    return handleError(res, error, "Unable to list students.");
  }
};

export const createStudent = async (req, res) => {
  try {
    const { admissionNumber: submittedAdmissionNumber, firstName, middleName, lastName, dateOfBirth, gender, classroom, guardians = [], medicalNotes, address, uniform } = req.body || {};
    if (!firstName || !lastName || !dateOfBirth || !validId(classroom)) throw badRequest("First and last name, date of birth, and class are required.");
    const dob = new Date(dateOfBirth);
    if (!Number.isFinite(dob.getTime()) || dob >= new Date()) throw badRequest("Enter a valid date of birth in the past.");
    const classRecord = await schoolClassModel.findById(classroom);
    if (!classRecord || !classRecord.active) throw badRequest("Choose an active class.");
    const existingCount = await schoolStudentModel.countDocuments({ classroom, status: "active" });
    if (existingCount >= classRecord.capacity) throw badRequest("This class has reached its student capacity.");
    const guardianIds = [...new Set((Array.isArray(guardians) ? guardians : []).map(String))];
    if (guardianIds.some((id) => !validId(id))) throw badRequest("One or more guardian IDs are invalid.");
    const foundGuardians = await schoolGuardianModel.find({ _id: { $in: guardianIds } }).select("_id");
    if (foundGuardians.length !== guardianIds.length) throw badRequest("One or more guardians were not found.");
    const admissionNumber = submittedAdmissionNumber || await generateSchoolId("student", "student");
    const student = await schoolStudentModel.create({
      admissionNumber, firstName, middleName, lastName, dateOfBirth: dob, gender,
      stage: classRecord.stage, classroom, academicYear: classRecord.academicYear,
      guardians: guardianIds, medicalNotes, address, uniform: cleanUniform(uniform),
    });
    if (guardianIds.length) await schoolGuardianModel.updateMany({ _id: { $in: guardianIds } }, { $addToSet: { students: student._id } });
    await student.populate("stage", "name code");
    await student.populate("classroom", "name section academicYear");
    await student.populate("guardians", "fullName relationship phone email");
    return res.status(201).json({ message: "Student enrolled successfully.", student });
  } catch (error) {
    return handleError(res, error, "Unable to enroll student.");
  }
};

export const updateStudent = async (req, res) => {
  try {
    const student = await schoolStudentModel.findById(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found." });
    const allowed = ["firstName", "middleName", "lastName", "dateOfBirth", "gender", "status", "medicalNotes", "address"];
    for (const field of allowed) if (req.body?.[field] !== undefined) student[field] = req.body[field];
    if (req.body?.uniform !== undefined) student.uniform = cleanUniform(req.body.uniform);
    if (req.body?.classroom !== undefined) {
      if (!validId(req.body.classroom)) throw badRequest("Invalid class ID.");
      const classroom = await schoolClassModel.findById(req.body.classroom);
      if (!classroom) throw badRequest("Class not found.");
      const count = await schoolStudentModel.countDocuments({ classroom: classroom._id, status: "active", _id: { $ne: student._id } });
      if (count >= classroom.capacity) throw badRequest("The selected class has reached its capacity.");
      student.classroom = classroom._id;
      student.stage = classroom.stage;
      student.academicYear = classroom.academicYear;
    }
    if (req.body?.guardians !== undefined) {
      const ids = [...new Set((Array.isArray(req.body.guardians) ? req.body.guardians : []).map(String))];
      if (ids.some((id) => !validId(id))) throw badRequest("One or more guardian IDs are invalid.");
      const found = await schoolGuardianModel.find({ _id: { $in: ids } }).select("_id");
      if (found.length !== ids.length) throw badRequest("One or more guardians were not found.");
      await schoolGuardianModel.updateMany({ _id: { $in: student.guardians } }, { $pull: { students: student._id } });
      student.guardians = ids;
      await schoolGuardianModel.updateMany({ _id: { $in: ids } }, { $addToSet: { students: student._id } });
    }
    await student.save();
    await student.populate("stage", "name code");
    await student.populate("classroom", "name section academicYear");
    await student.populate("guardians", "fullName relationship phone email");
    return res.json({ message: "Student record updated.", student });
  } catch (error) {
    return handleError(res, error, "Unable to update student.");
  }
};

export const listGuardians = async (_req, res) => res.json({ guardians: await schoolGuardianModel.find().populate("students", "admissionNumber firstName lastName").sort({ fullName: 1 }).limit(1000) });
export const createGuardian = async (req, res) => {
  try {
    const { fullName, relationship, phone, secondaryPhone, email, password, address, occupation, emergencyContact } = req.body || {};
    if (!fullName || !relationship || !phone || !email || !password) throw badRequest("Guardian name, relationship, phone, email, and an initial password are required.");
    if (String(password).length < 10) throw badRequest("Parent password must be at least 10 characters.");
    const guardianId = await generateSchoolId("user", "parent");
    const user = await userModel.create({ name: fullName, email: String(email).trim().toLowerCase(), password: await bcrypt.hash(String(password), 12), employeeId: guardianId, role: "parent", jobTitle: "Parent / Guardian", phone });
    const guardian = await schoolGuardianModel.create({ guardianId, user: user._id, fullName, relationship, phone, secondaryPhone, email, address, occupation, emergencyContact });
    return res.status(201).json({ message: "Guardian account created. They can now sign in to view their linked students.", guardian, account: { employeeId: guardianId, email: user.email } });
  } catch (error) {
    return handleError(res, error, "Unable to register guardian.");
  }
};

export const listSubjects = async (_req, res) => res.json({ subjects: await schoolSubjectModel.find({ active: true }).populate("stage", "name").sort({ name: 1 }) });
export const createSubject = async (req, res) => {
  try {
    const { name, code, stage, description } = req.body || {};
    if (!name || !code) throw badRequest("Subject name and code are required.");
    if (stage && !validId(stage)) throw badRequest("Invalid school stage.");
    const subject = await schoolSubjectModel.create({ name, code, stage: stage || null, description });
    return res.status(201).json({ message: "Subject created.", subject });
  } catch (error) {
    return handleError(res, error, "Unable to create subject.");
  }
};

export const listTeachers = async (_req, res) => {
  try {
    const teachers = await userModel.find({ role: "teacher" }).select("-password").sort({ name: 1 });
    return res.json({ teachers });
  } catch (error) {
    return handleError(res, error, "Unable to list teachers.");
  }
};

async function createStaff(req, res, role) {
  try {
    const { name, email, password, employeeId: submittedEmployeeId, department, jobTitle, phone, specialties = [] } = req.body || {};
    if (!name || !email || !password) throw badRequest("Name, email, and password are required.");
    if (String(password).length < 10) throw badRequest("Password must be at least 10 characters.");
    const employeeId = submittedEmployeeId || await generateSchoolId("user", role);
    const staff = await userModel.create({
      name: String(name).trim(), email: String(email).trim().toLowerCase(),
      password: await bcrypt.hash(String(password), 12), employeeId: String(employeeId).trim(),
      role, department, jobTitle: jobTitle || role.replaceAll("_", " "), phone,
      specialties: Array.isArray(specialties) ? specialties.map((item) => String(item).trim()).filter(Boolean) : [],
    });
    const clean = staff.toObject();
    delete clean.password;
    return res.status(201).json({ message: "Staff account created.", staff: clean });
  } catch (error) {
    return handleError(res, error, "Unable to create staff account.");
  }
}
export const createTeacher = (req, res) => createStaff(req, res, "teacher");
export const listSupervisors = async (_req, res) => {
  const supervisors = await userModel.find({ role: "supervisor" }).select("-password").sort({ name: 1 });
  return res.json({ supervisors });
};
export const createSupervisor = (req, res) => createStaff(req, res, "supervisor");
export const listSchoolAdmins = async (_req, res) => {
  const admins = await userModel.find({ role: "school_admin" }).select("-password").sort({ name: 1 });
  return res.json({ admins });
};
export const createSchoolAdmin = (req, res) => createStaff(req, res, "school_admin");

const SCHOOL_STAFF_ROLES = [
  "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor",
  "transport_manager", "bus_supervisor", "driver", "accountant",
  "accounting_manager", "receptionist", "security", "cleaner", "nurse",
];
export const listStaff = async (req, res) => {
  const role = String(req.query.role || "").trim().toLowerCase();
  const filter = role && SCHOOL_STAFF_ROLES.includes(role) ? { role } : { role: { $in: SCHOOL_STAFF_ROLES } };
  const staff = await userModel.find(filter).select("-password").sort({ role: 1, name: 1 }).limit(2000);
  return res.json({ staff });
};
export const createStaffMember = async (req, res) => {
  const role = String(req.body?.role || "").trim().toLowerCase();
  if (!SCHOOL_STAFF_ROLES.includes(role)) return res.status(400).json({ message: "Choose a supported school staff role." });
  if (role === "school_admin" && req.user.role !== "admin") return res.status(403).json({ message: "Only the system administrator can create school administrators." });
  return createStaff(req, res, role);
};

export const listAssignments = async (_req, res) => {
  try {
    const assignments = await teachingAssignmentModel.find().populate("teacher", "name employeeId department").populate("subject", "name code").populate({ path: "classroom", populate: { path: "stage", select: "name code" } }).sort({ academicYear: -1 });
    return res.json({ assignments });
  } catch (error) {
    return handleError(res, error, "Unable to list teaching assignments.");
  }
};

export const createAssignment = async (req, res) => {
  try {
    const { teacher, subject, classroom, academicYear } = req.body || {};
    if (![teacher, subject, classroom].every(validId) || !academicYear) throw badRequest("Teacher, subject, class, and academic year are required.");
    const [teacherRecord, subjectRecord, classRecord] = await Promise.all([
      userModel.findOne({ _id: teacher, role: "teacher" }),
      schoolSubjectModel.findById(subject),
      schoolClassModel.findById(classroom),
    ]);
    if (!teacherRecord || !subjectRecord || !classRecord) throw badRequest("Choose an existing teacher, subject, and class.");
    if (classRecord.academicYear !== academicYear) throw badRequest("Academic year must match the selected class.");
    if (subjectRecord.stage && String(subjectRecord.stage) !== String(classRecord.stage)) throw badRequest("This subject is not assigned to the selected stage.");
    const assignment = await teachingAssignmentModel.create({ teacher, subject, classroom, academicYear });
    await assignment.populate("teacher", "name employeeId");
    await assignment.populate("subject", "name code");
    await assignment.populate("classroom", "name section academicYear");
    return res.status(201).json({ message: "Teaching assignment created.", assignment });
  } catch (error) {
    return handleError(res, error, "Unable to create teaching assignment.");
  }
};


