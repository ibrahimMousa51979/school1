import { schoolStudentModel } from "../../../models/school/schoolStudent.model.js";
import { schoolGuardianModel } from "../../../models/school/schoolGuardian.model.js";
import { schoolAnnouncementModel } from "../../../models/school/schoolAnnouncement.model.js";
import { schoolTestModel } from "../../../models/school/schoolTest.model.js";
import { schoolFacilityItemModel } from "../../../models/school/schoolFacilityItem.model.js";
import { schoolSubjectModel } from "../../../models/school/schoolSubject.model.js";
import { schoolClassModel } from "../../../models/school/schoolClass.model.js";
import { schoolStageModel } from "../../../models/school/schoolStage.model.js";
import { userModel } from "../../../models/user/user.model.js";
import { audienceFilter, LEADER_ROLES } from "../../utils/audience.js";

// Global search for the navbar. Results are scoped by the caller's role:
// parents only ever see their own children (plus public announcements/tests),
// staff categories follow the same roles that may open those sections.
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rx = (q) => new RegExp(escapeRegex(q), "i");
const LIMIT = 6;

const SECTION_CATALOG = [
  ["overview", "Overview", "نظرة عامة"], ["stages", "Stages", "المراحل"], ["classes", "Classes", "الفصول"],
  ["students", "Students", "الطلاب"], ["guardians", "Parents / Guardians", "أولياء الأمور"],
  ["teachers", "Teachers", "المعلمون"], ["supervisors", "Supervisors", "المشرفون"], ["admins", "School Principal", "مدير المدرسة/ مديرة المدرسة"],
  ["staff", "Staff Accounts", "حسابات الموظفين"], ["subjects", "Subjects", "المواد"],
  ["assignments", "Teaching Assignments", "تكليفات المعلمين"], ["timetable", "Timetable", "الجدول الدراسي"],
  ["exams", "Exams", "الامتحانات"], ["marks", "Marks", "الدرجات"], ["attendance", "Student Attendance", "حضور الطلاب"],
  ["transport", "Buses & Routes", "الحافلات والمسارات"], ["finance", "Accounting", "المحاسبة"],
  ["payments", "Payments", "المدفوعات"], ["sap", "SAP Integration", "تكامل SAP"],
  ["announcements", "Announcements", "الإعلانات"], ["tests", "Tests (Google Forms)", "الاختبارات"],
  ["calendar", "Academic Calendar", "التقويم الأكاديمي"], ["behavior", "Behavior Tracker", "متابعة السلوك"],
  ["documents", "Documents", "المستندات"], ["audit-log", "Audit Log", "سجل التدقيق"],
  ["visitors", "Visitors & Security", "الزوار والأمن"], ["nursing", "School Nursing", "التمريض المدرسي"],
  ["facilities", "Facilities & Equipment", "المرافق والمعدات"], ["chat", "School Chat", "محادثة المدرسة"],
];

function visibleSections(role) {
  const leaders = LEADER_ROLES;
  return SECTION_CATALOG.filter(([id]) => {
    if (role === "parent") return ["announcements", "tests", "payments", "chat"].includes(id);
    if (role === "nurse") return id === "nursing";
    if (id === "nursing") return leaders.includes(role);
    if (id === "admins") return role === "admin";
    if (["overview", "stages", "classes", "students", "guardians", "teachers", "supervisors", "staff", "subjects", "assignments"].includes(id)) return leaders.includes(role);
    if (["timetable", "exams", "marks"].includes(id)) return [...leaders, "teacher", "supervisor"].includes(role);
    if (id === "attendance") return [...leaders, "teacher", "supervisor", "floor_supervisor", "receptionist", "security"].includes(role);
    if (id === "transport") return [...leaders, "transport_manager", "bus_supervisor", "driver"].includes(role);
    if (["finance", "sap", "payments", "audit-log"].includes(id)) return [...leaders, "accountant", "accounting_manager"].includes(role);
    if (id === "visitors") return [...leaders, "receptionist", "security"].includes(role);
    if (id === "behavior") return [...leaders, "teacher", "supervisor", "floor_supervisor"].includes(role);
    return true;
  });
}

export const globalSearch = async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 80);
  if (q.length < 2) return res.json({ query: q, results: [] });
  const role = String(req.user?.role || "").toLowerCase();
  const pattern = rx(q);
  const results = [];
  const push = (type, panel, title, subtitle) => results.push({ type, panel, title, subtitle: subtitle || "" });

  // Sections (client navigates by panel id).
  for (const [id, labelEn, labelAr] of visibleSections(role)) {
    if (pattern.test(labelEn) || pattern.test(labelAr) || pattern.test(id)) {
      push("section", id, labelEn, labelAr);
    }
  }

  const jobs = [];
  const leaders = LEADER_ROLES.includes(role);
  const canSeeStudents = leaders || ["teacher", "supervisor", "floor_supervisor", "receptionist", "security", "transport_manager", "accountant", "accounting_manager"].includes(role);

  if (canSeeStudents || role === "parent") {
    jobs.push((async () => {
      let filter = { $or: [{ firstName: pattern }, { middleName: pattern }, { lastName: pattern }, { admissionNumber: pattern }] };
      if (role === "parent") {
        const guardian = await schoolGuardianModel.findOne({ user: req.user._id || req.user.id }).select("students").lean();
        filter = { _id: { $in: guardian?.students || [] }, ...filter };
      }
      const students = await schoolStudentModel.find(filter).select("firstName middleName lastName admissionNumber status").limit(LIMIT).lean();
      students.forEach((s) => push("student", "students", `${s.firstName} ${s.middleName || ""} ${s.lastName}`.replace(/\s+/g, " ").trim(), s.admissionNumber));
    })());
  }

  if (leaders) {
    jobs.push((async () => {
      const staff = await userModel.find({
        role: { $nin: ["parent", "student"] },
        $or: [{ name: pattern }, { employeeId: pattern }, { email: pattern }, { jobTitle: pattern }],
      }).select("name employeeId role jobTitle").limit(LIMIT).lean();
      staff.forEach((s) => push("staff", s.role === "teacher" ? "teachers" : s.role === "supervisor" || s.role === "floor_supervisor" ? "supervisors" : "staff",
        s.name, [s.employeeId, s.jobTitle || s.role].filter(Boolean).join(" · ")));
    })());
    jobs.push((async () => {
      const guardians = await schoolGuardianModel.find({ $or: [{ fullName: pattern }, { guardianId: pattern }, { phone: pattern }, { email: pattern }] })
        .select("fullName guardianId phone").limit(LIMIT).lean();
      guardians.forEach((g) => push("guardian", "guardians", g.fullName, [g.guardianId, g.phone].filter(Boolean).join(" · ")));
    })());
    jobs.push((async () => {
      const [stages, classes, subjects] = await Promise.all([
        schoolStageModel.find({ $or: [{ name: pattern }, { code: pattern }] }).select("name code").limit(3).lean(),
        schoolClassModel.find({ $or: [{ name: pattern }, { section: pattern }, { room: pattern }] }).select("name section academicYear").limit(3).lean(),
        schoolSubjectModel.find({ $or: [{ name: pattern }, { nameAr: pattern }, { nameEn: pattern }, { code: pattern }] }).select("name nameAr nameEn code").limit(3).lean(),
      ]);
      stages.forEach((s) => push("stage", "stages", s.name, s.code));
      classes.forEach((c) => push("class", "classes", `${c.name} · ${c.section}`, c.academicYear));
      subjects.forEach((s) => push("subject", "subjects", s.nameEn || s.name, [s.nameAr, s.code].filter(Boolean).join(" · ")));
    })());
  }

  // Announcements + tests: audience/published scoped for everyone.
  jobs.push((async () => {
    const now = new Date();
    const announcements = await schoolAnnouncementModel.find({
      ...audienceFilter(role),
      publishAt: { $lte: now },
      $and: [{ $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }] }],
      $or: [{ title: pattern }, { titleAr: pattern }, { content: pattern }, { contentAr: pattern }],
    }).select("title titleAr").sort({ publishAt: -1 }).limit(LIMIT).lean();
    announcements.forEach((a) => push("announcement", "announcements", a.titleAr || a.title, a.titleAr ? a.title : ""));
  })());
  jobs.push((async () => {
    const filter = { $or: [{ title: pattern }, { description: pattern }] };
    if (!leaders && role !== "teacher") filter.isPublished = true;
    const tests = await schoolTestModel.find(filter).select("title description").sort({ createdAt: -1 }).limit(LIMIT).lean();
    tests.forEach((t) => push("test", "tests", t.title, (t.description || "").slice(0, 80)));
  })());

  if (role !== "parent") {
    jobs.push((async () => {
      const items = await schoolFacilityItemModel.find({ $or: [{ name: pattern }, { location: pattern }, { responsible: pattern }, { notes: pattern }] })
        .select("name category location quantity").limit(LIMIT).lean();
      items.forEach((i) => push("equipment", "facilities", i.name, [i.category, i.location, `×${i.quantity}`].filter(Boolean).join(" · ")));
    })());
  }

  await Promise.allSettled(jobs);
  const order = { section: 0, student: 1, staff: 2, guardian: 3, announcement: 4, test: 5, equipment: 6, stage: 7, class: 8, subject: 9 };
  results.sort((a, b) => (order[a.type] ?? 99) - (order[b.type] ?? 99));
  return res.json({ query: q, results: results.slice(0, 30) });
};
