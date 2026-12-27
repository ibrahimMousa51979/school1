import { Router } from "express";
import { authenticate, authenticateAttendanceDevice, restrictTo } from "../../middleware/auth.middleware.js";
import * as schoolController from "./school.controller.js";
import * as academic from "./schoolAcademic.controller.js";
import * as studentAttendance from "./schoolAttendance.controller.js";
import * as transport from "./schoolTransport.controller.js";
import * as finance from "./schoolFinance.controller.js";
import * as security from "./schoolSecurity.controller.js";
import * as parent from "./schoolParent.controller.js";
import * as clinic from "./schoolClinic.controller.js";
import * as sickLeave from "./schoolSickLeave.controller.js";
import * as generalRegister from "./schoolGeneralRegister.controller.js";
import * as sap from "./sapIntegration.controller.js";
import * as search from "./schoolSearch.controller.js";
import * as profilePhoto from "./schoolProfilePhoto.controller.js";
import * as chat from "./schoolChat.controller.js";
import announcementRouter from "./schoolAnnouncement.router.js";
import calendarRouter from "./schoolCalendarEvent.router.js";
import behaviorRouter from "./schoolBehavior.router.js";
import documentRouter from "./schoolDocument.router.js";
import auditLogRouter from "./schoolAuditLog.router.js";
import paymentRouter from "./schoolPayment.router.js";
import testRouter from "./schoolTest.router.js";
import facilityRouter from "./schoolFacility.router.js";
import notificationRouter from "./schoolNotification.router.js";
import postRouter from "./schoolPost.router.js";

const router = Router();
const signedIn = authenticate;
const principals = [authenticate, restrictTo("admin", "school_admin", "vice_principal")];
const attendanceStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "receptionist", "security", "transport_manager", "bus_supervisor", "driver")];
const transportManagers = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "transport_manager")];
const transportStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "transport_manager", "bus_supervisor", "driver", "security")];
const financeStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager")];
const visitorStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "receptionist", "security")];
const academicStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor")];
const schoolAdmins = principals;
const clinicStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "nurse")];
const classroomStaff = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "receptionist", "security", "transport_manager", "accountant", "accounting_manager")];

// Global navbar search (role-scoped results).
router.get("/search", authenticate, search.globalSearch);

// School administration: distinct data and API namespace from the blog.
router.get("/dashboard", ...principals, schoolController.getDashboard);
router.get("/stages", ...schoolAdmins, schoolController.listStages);
router.post("/stages", ...schoolAdmins, schoolController.createStage);
router.patch("/stages/:id", ...schoolAdmins, schoolController.updateStage);
router.get("/classes", ...classroomStaff, schoolController.listClasses);
router.post("/classes", ...schoolAdmins, schoolController.createClass);
router.patch("/classes/:id", ...schoolAdmins, schoolController.updateClass);
router.get("/students", ...classroomStaff, schoolController.listStudents);
router.post("/students", ...schoolAdmins, schoolController.createStudent);
router.patch("/students/:id", ...schoolAdmins, schoolController.updateStudent);
router.patch("/students/:id/uniform", authenticate, restrictTo("admin", "school_admin", "vice_principal", "accountant", "accounting_manager", "receptionist"), schoolController.updateStudentUniform);
router.get("/guardians", ...schoolAdmins, schoolController.listGuardians);
router.post("/guardians", ...schoolAdmins, schoolController.createGuardian);
router.get("/subjects", ...academicStaff, schoolController.listSubjects);
router.post("/subjects", ...schoolAdmins, schoolController.createSubject);
router.get("/staff", ...schoolAdmins, schoolController.listStaff);
router.post("/staff", ...schoolAdmins, schoolController.createStaffMember);
router.get("/teachers", ...schoolAdmins, schoolController.listTeachers);
router.post("/teachers", ...schoolAdmins, schoolController.createTeacher);
router.get("/supervisors", ...schoolAdmins, schoolController.listSupervisors);
router.post("/supervisors", ...schoolAdmins, schoolController.createSupervisor);
router.get("/admins", authenticate, restrictTo("admin"), schoolController.listSchoolAdmins);
router.post("/admins", authenticate, restrictTo("admin"), schoolController.createSchoolAdmin);
router.get("/assignments", ...schoolAdmins, schoolController.listAssignments);
router.post("/assignments", ...schoolAdmins, schoolController.createAssignment);

// Clinic visits require nurse or school leadership access.
router.get("/clinic", ...clinicStaff, clinic.getClinicData);
router.post("/clinic/visits", ...clinicStaff, clinic.recordClinicVisit);

// Sick leave certificates + register: nurse/leadership issue and cancel;
// teachers/supervisors view the student register (staff leaves stay private).
const sickLeaveViewers = [authenticate, restrictTo("admin", "school_admin", "vice_principal", "nurse", "teacher", "supervisor", "floor_supervisor")];
router.get("/sick-leaves", ...sickLeaveViewers, sickLeave.getSickLeaves);
router.post("/sick-leaves", ...clinicStaff, sickLeave.createSickLeave);
router.patch("/sick-leaves/:id/cancel", ...clinicStaff, sickLeave.cancelSickLeave);
// Attendance register per class/stage for one day (printable).
router.get("/registers/attendance", ...sickLeaveViewers, studentAttendance.getAttendanceRegister);
// Whole-school register: private to school administration / admin only.
router.get("/registers/general", ...principals, generalRegister.getGeneralRegister);
// Grades register: leadership all, teachers own class+subject, supervisors own classes.
router.get("/registers/grades", authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor"), generalRegister.getGradesRegister);

// Schedules, examinations, grades, and student daily attendance.
router.get("/timetable", ...academicStaff, academic.listTimetable);
router.post("/timetable", authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher"), academic.createTimetableEntry);
router.get("/exams", ...academicStaff, academic.listExams);
router.post("/exams", authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher"), academic.createExam);
router.get("/marks", authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "parent"), academic.listMarks);
router.post("/marks", authenticate, restrictTo("admin", "school_admin", "vice_principal", "teacher"), academic.saveMarks);
router.get("/student-attendance/settings", signedIn, studentAttendance.getStudentAttendanceSettings);
router.put("/student-attendance/settings", ...schoolAdmins, studentAttendance.updateStudentAttendanceSettings);
router.get("/student-attendance", ...attendanceStaff, studentAttendance.listStudentAttendance);
router.post("/student-attendance/check-in", ...attendanceStaff, studentAttendance.studentCheckIn);
router.post("/student-attendance/check-out", ...attendanceStaff, studentAttendance.studentCheckOut);
router.post("/student-attendance/roll-call", ...academicStaff, studentAttendance.markClassAttendance);
router.post("/student-attendance/device", authenticateAttendanceDevice, studentAttendance.studentDeviceWebhook);

// Transportation, route assignment, and bus board/alight scans.
router.get("/buses", ...transportStaff, transport.listBuses);
router.post("/buses", ...transportManagers, transport.createBus);
router.get("/bus-routes", ...transportStaff, transport.listBusRoutes);
router.post("/bus-routes", ...transportManagers, transport.createBusRoute);
router.get("/transport-assignments", ...transportStaff, transport.listStudentTransport);
router.post("/transport-assignments", ...transportManagers, transport.assignStudentTransport);
router.get("/bus-staff", ...transportManagers, transport.listDriversAndBusSupervisors);
router.get("/bus-trips", ...transportStaff, transport.listBusTripEvents);
router.post("/bus-trips", ...transportStaff, transport.recordBusTripEvent);

// School accounting: invoices, receipts, and immutable posted transactions.
router.get("/finance/dashboard", ...financeStaff, finance.getFinanceDashboard);
router.get("/finance/invoices", ...financeStaff, finance.listInvoices);
router.post("/finance/invoices", ...financeStaff, finance.createInvoice);
router.post("/finance/invoices/:id/payments", ...financeStaff, finance.recordInvoicePayment);
router.get("/finance/transactions", ...financeStaff, finance.listTransactions);
router.post("/finance/transactions", ...financeStaff, finance.createTransaction);
router.get("/sap/status", ...financeStaff, sap.getSapStatus);
router.post("/sap/test", ...financeStaff, sap.testSapConnection);
router.post("/sap/export-transactions", ...financeStaff, sap.exportTransactionsToSap);
router.get("/profile-photos/users/:id", authenticate, profilePhoto.getUserPhoto);
router.get("/profile-photos/me", authenticate, profilePhoto.getOwnPhoto);
router.put("/profile-photos/me", authenticate, profilePhoto.uploadOwnPhoto);
router.get("/profile-photos/students/:id", authenticate, profilePhoto.getStudentPhoto);
router.put("/profile-photos/students/:id", ...schoolAdmins, profilePhoto.uploadStudentPhoto);

// Reception and security visitor register.
router.get("/visitors", ...visitorStaff, security.listVisitors);
router.post("/visitors/check-in", ...visitorStaff, security.registerVisitor);
router.patch("/visitors/:id/check-out", ...visitorStaff, security.checkoutVisitor);

// Parent portal: each response is scoped to children connected to this parent account.
router.get("/parent/children", authenticate, restrictTo("parent"), parent.getParentChildren);
router.get("/parent/attendance", authenticate, restrictTo("parent"), parent.getParentAttendance);
router.get("/parent/marks", authenticate, restrictTo("parent"), parent.getParentMarks);
router.get("/parent/invoices", authenticate, restrictTo("parent"), parent.getParentInvoices);
router.get("/parent/clinic-visits", authenticate, restrictTo("parent"), clinic.getParentClinicVisits);
router.get("/parent/sick-leaves", authenticate, restrictTo("parent"), sickLeave.getParentSickLeaves);

// Chat: available to all authenticated roles (staff, parents, students).
router.get("/chat/users", authenticate, chat.listChatUsers);
router.get("/chat/rooms", authenticate, chat.listChatRooms);
router.post("/chat/rooms", authenticate, chat.createChatRoom);
router.get("/chat/rooms/:roomId/messages", authenticate, chat.listMessages);
router.post("/chat/rooms/:roomId/messages", authenticate, chat.sendMessage);
router.post("/chat/rooms/:roomId/read", authenticate, chat.markRead);

// Communications: Announcements, Calendar, Behavior, Documents, Audit Log
router.use("/announcements", announcementRouter);
router.use("/calendar", calendarRouter);
router.use("/behavior", behaviorRouter);
router.use("/documents", documentRouter);
router.use("/audit-logs", auditLogRouter);
router.use("/payments", paymentRouter);
router.use("/tests", testRouter);
router.use("/facilities", facilityRouter);
router.use("/notifications", notificationRouter);
router.use("/posts", postRouter);

export default router;

