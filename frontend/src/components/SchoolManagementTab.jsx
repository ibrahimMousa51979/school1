import { useCallback, useEffect, useState } from "react";
import { checkOutVisitor, createSchoolRecord, getSchoolData, recordInvoicePayment, saveAttendanceMethods, saveStudentMarks } from "../api/schoolApi";
import api from "../api/axiosClient";
import SchoolBrandBanner from "./SchoolBrandBanner";
import SchoolNursingTab from "./SchoolNursingTab";
import SapIntegrationPanel from "./SapIntegrationPanel";
import ProfilePhoto from "./ProfilePhoto";
import ChatRoom from "./ChatRoom";
import Announcements from "./Announcements";
import SchoolPosts from "./SchoolPosts";
import { todayLocal, academicYearFor, currentTermLabel } from "../utils/dates.js";
import SchoolTests from "./SchoolTests";
import AcademicCalendar from "./AcademicCalendar";
import BehaviorTracker from "./BehaviorTracker";
import DocumentManager from "./DocumentManager";
import AuditLog from "./AuditLog";
import SchoolFacilities from "./SchoolFacilities";
import SchoolRegisters from "./SchoolRegisters";
import { EmailLink, PhoneLinks } from "./ContactLinks.jsx";
import { Eye, EyeOff, Menu, X } from "lucide-react";
import { sectionTheme, sectionStyle } from "../utils/sectionTheme.js";

const panelNames = [
  ["overview", "Overview", "نظرة عامة"], ["stages", "Stages", "المراحل"], ["classes", "Classes", "الفصول"],
  ["students", "Students", "الطلاب"], ["guardians", "Parents / Guardians", "أولياء الأمور"],
  ["teachers", "Teachers", "المعلمون"], ["supervisors", "Supervisors", "المشرفون"], ["admins", "School Principal", "مدير المدرسة/ مديرة المدرسة"],
  ["staff", "Staff Accounts", "حسابات الموظفين"], ["subjects", "Subjects", "المواد"], ["assignments", "Teaching Assignments", "تكليفات المعلمين"],
  ["timetable", "Timetable", "الجدول الدراسي"], ["exams", "Exams", "الامتحانات"], ["marks", "Marks", "الدرجات"],
  ["attendance", "Student Attendance", "حضور الطلاب"], ["transport", "Buses & Routes", "الحافلات والمسارات"],
  ["finance", "Accounting", "المحاسبة"], ["payments", "Payments", "المدفوعات"], ["sap", "SAP Integration", "تكامل SAP"],
  ["announcements", "Announcements", "الإعلانات"], ["posts", "School Posts", "منشورات المدرسة"], ["tests", "Tests (Google Forms)", "الاختبارات"], ["calendar", "Academic Calendar", "التقويم الأكاديمي"], ["behavior", "Behavior Tracker", "متابعة السلوك"],
  ["documents", "Documents", "المستندات"], ["audit-log", "Audit Log", "سجل التدقيق"], ["visitors", "Visitors & Security", "الزوار والأمن"], ["nursing", "School Nursing", "التمريض المدرسي"],
  ["facilities", "Facilities & Equipment", "المرافق والمعدات"], ["registers", "School Registers", "سجلات المدرسة"], ["chat", "School Chat", "محادثة المدرسة"],
];

// Display-only labels for enum/status values; the values sent to the API are unchanged.
const enumLabels = {
  ar: { admin: "مدير النظام", school_admin: "مدير المدرسة/ مديرة المدرسة", vice_principal: "نائب المدير", teacher: "معلم", supervisor: "مشرف", floor_supervisor: "مشرف طابق", transport_manager: "مدير النقل", bus_supervisor: "مشرف حافلة", driver: "سائق", accountant: "محاسب", accounting_manager: "مدير المحاسبة", receptionist: "موظف استقبال", security: "مسؤول الأمن", cleaner: "عامل نظافة", nurse: "ممرض", parent: "ولي أمر", student: "طالب", guardian: "ولي أمر",
    Monday: "الاثنين", Tuesday: "الثلاثاء", Wednesday: "الأربعاء", Thursday: "الخميس", Friday: "الجمعة", Saturday: "السبت", Sunday: "الأحد",
    Present: "حاضر", Absent: "غائب", Late: "متأخر", Excused: "بعذر",
    active: "نشط", inactive: "غير نشط", graduated: "متخرج", withdrawn: "منسحب", suspended: "موقوف", transferred: "منقول",
    unpaid: "غير مدفوعة", part_paid: "مدفوعة جزئيًا", paid: "مدفوعة", overdue: "متأخرة",
    inside: "بالداخل", checked_out: "غادر", income: "إيراد", expense: "مصروف",
    cash: "نقدًا", card: "بطاقة", bank_transfer: "تحويل بنكي", other: "أخرى",
    female: "أنثى", male: "ذكر", unspecified: "غير محدد",
    MANUAL: "يدوي", BARCODE_QR: "باركود / QR", HAND_BIOMETRIC: "بصمة اليد", FACE_BIOMETRIC: "بصمة الوجه" },
  en: { admin: "System Admin", school_admin: "School Principal", vice_principal: "Vice Principal", teacher: "Teacher", supervisor: "Supervisor", floor_supervisor: "Floor Supervisor", transport_manager: "Transport Manager", bus_supervisor: "Bus Supervisor", driver: "Driver", accountant: "Accountant", accounting_manager: "Accounting Manager", receptionist: "Receptionist", security: "Security", cleaner: "Cleaner", nurse: "Nurse", parent: "Parent", student: "Student", guardian: "Guardian",
    active: "Active", inactive: "Inactive", graduated: "Graduated", withdrawn: "Withdrawn", suspended: "Suspended", transferred: "Transferred",
    unpaid: "Unpaid", part_paid: "Part paid", paid: "Paid", overdue: "Overdue",
    inside: "Inside", checked_out: "Checked out", income: "Income", expense: "Expense",
    cash: "Cash", card: "Card", bank_transfer: "Bank transfer", other: "Other",
    female: "Female", male: "Male", unspecified: "Unspecified",
    MANUAL: "Manual", BARCODE_QR: "Barcode / QR", HAND_BIOMETRIC: "Hand biometric", FACE_BIOMETRIC: "Face biometric" },
};
function enumLabel(value, uiLanguage) { return enumLabels[uiLanguage]?.[value] || value; }
// Stored period labels (e.g. "Term 1", "September 2026") shown in the selected language.
function displayPeriod(value, uiLanguage) {
  if (!value) return value;
  const months = { January: "يناير", February: "فبراير", March: "مارس", April: "أبريل", May: "مايو", June: "يونيو", July: "يوليو", August: "أغسطس", September: "سبتمبر", October: "أكتوبر", November: "نوفمبر", December: "ديسمبر" };
  let text = String(value);
  if (uiLanguage === "ar") { text = text.replace(/^Term\s+(\d+)$/, "الفصل $1"); for (const [en, ar] of Object.entries(months)) text = text.replace(en, ar); }
  else { text = text.replace(/^الفصل\s+(\d+)$/, "Term $1"); for (const [en, ar] of Object.entries(months)) text = text.replace(ar, en); }
  return text;
}

function Input({ label, name, value, onChange, type = "text", required = false, options, multiple = false, language, className = "" }) { const [showPassword, setShowPassword] = useState(false);
  const uiLanguage = language || (String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en");
  const common = { name, value, required, className, onChange: (event) => onChange(name, multiple ? Array.from(event.target.selectedOptions, (option) => option.value) : event.target.value), style: { width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "6px", ...(["subject-select", "period-select"].includes(className) ? { backgroundColor: "#dcfce7", borderColor: "#16a34a", color: "#14532d" } : {}) } };
  return <label className="field-label">{label}
    {options ? <select {...common} multiple={multiple}>{!multiple && <option value="">{uiLanguage === "ar" ? "اختر..." : "Choose..."}</option>}{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
      : type === "password" ? <div className="password-input"><input {...common} type={showPassword ? "text" : "password"} /><button type="button" className="password-toggle" aria-label={showPassword ? (uiLanguage === "ar" ? "إخفاء كلمة المرور" : "Hide password") : (uiLanguage === "ar" ? "إظهار كلمة المرور" : "Show password")} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div> : <input {...common} type={type} />}</label>;
}

function Records({ records, columns, highlightFailures = false, language }) {
  const uiLanguage = language || (String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en");
  if (!records?.length) return <p>{uiLanguage === "ar" ? "لا توجد سجلات بعد." : "No records yet."}</p>;
  return <div className="records-wrap"><table className="records-table">
    <thead><tr>{columns.map(([label]) => <th key={label}>{label}</th>)}</tr></thead>
    <tbody>{records.map((record) => <tr key={record._id} style={highlightFailures && Number(record.percentage) < 50 ? { backgroundColor: "#fee2e2", color: "#991b1b" } : undefined}>{columns.map(([label, value]) => <td key={label}>{value(record) ?? "—"}</td>)}</tr>)}</tbody>
  </table></div>;
}

export default function SchoolManagementTab({ user }) {
  const [panel, setPanel] = useState("overview");
  const [navOpen, setNavOpen] = useState(false);
  const [data, setData] = useState({ stages: [], classes: [], students: [], guardians: [], teachers: [], supervisors: [], staff: [], admins: [], subjects: [], assignments: [], timetable: [], exams: [], marks: [], attendance: [], buses: [], busRoutes: [], drivers: [], busSupervisors: [], transportAssignments: [], busTrips: [], invoices: [], transactions: [], visitors: [], dashboard: {} });
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [feesFilter, setFeesFilter] = useState("all");
  const [uniformFilter, setUniformFilter] = useState("all");
  const [uniformSize, setUniformSize] = useState("");

  const uiLanguage = String(localStorage.getItem("school_lang") || user?.language || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const role = String(user?.role || "").toLowerCase();
  const canManage = ["admin", "school_admin", "vice_principal"].includes(role);
  const canAccess = ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "transport_manager", "bus_supervisor", "driver", "accountant", "accounting_manager", "receptionist", "security", "nurse"].includes(role);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try { const loaded = await getSchoolData(String(user?.role || "").toLowerCase()); setData((current) => ({ ...current, ...loaded, dashboard: loaded.dashboard || current.dashboard || {} })); }
    catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر تحميل سجلات المدرسة." : "Unable to load school records.")); }
    finally { setLoading(false); }
  }, [user, uiLanguage]);
  useEffect(() => {
    if (canAccess) void Promise.resolve().then(refresh);
  }, [canAccess, refresh]);
  // Navbar global search navigates here; backend search already scopes
  // results to sections this role may open.
  useEffect(() => {
    const onOpenPanel = (event) => {
      if (panelNames.some(([panelId]) => panelId === event.detail)) {
        setPanel(event.detail); setForm({}); setNotice(""); setError(""); setNavOpen(false);
      }
    };
    window.addEventListener("school:open-panel", onOpenPanel);
    return () => window.removeEventListener("school:open-panel", onOpenPanel);
  }, []);

  const setValue = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  async function submit(event, kind) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      let payload = { ...form };
      if (kind === "students") { payload.uniform = { received: payload.uniformReceived === "yes", size: payload.uniformSize || "", receivedAt: payload.uniformReceived === "yes" ? todayLocal() : null }; delete payload.uniformReceived; delete payload.uniformSize; }
      if (kind === "classes") payload.capacity = Number(payload.capacity || 30);
      if (kind === "stages") payload.order = Number(payload.order);
      if (kind === "staff") {
        if (payload.specialties) payload.specialties = payload.specialties.split(",").map((item) => item.trim()).filter(Boolean);
      }
      if (kind === "staff") payload.role = payload.role || "teacher";
      if (kind === "timetable") { payload.teacher ||= user.id || user._id; payload.dayOfWeek = payload.dayOfWeek || "Monday"; }
      if (kind === "exams") {
        const selectedPeriod = payload.periodLabel || (payload.periodType === "monthly" ? "09" : "Term 1"); const month = String(selectedPeriod).padStart(2, "0");
        const monthLabel = new Intl.DateTimeFormat(uiLanguage, { month: "long" }).format(new Date(2026, Number(month) - 1, 1)); const startYear = Number(String(payload.academicYear || "").match(/\d{4}/)?.[0] || new Date().getFullYear()); const periodYear = Number(month) >= 9 ? startYear : startYear + 1;
        payload.term = payload.periodType === "monthly" ? `${periodYear}-${month}` : selectedPeriod; payload.periodLabel = payload.periodType === "monthly" ? `${monthLabel} ${periodYear}` : selectedPeriod; payload.termsPerYear = Number(payload.termsPerYear || 3);
        payload.examDate ||= todayLocal(); payload.academicYear ||= academicYearFor(); payload.assessmentComponents = { tasks: Number(payload.max_tasks ?? 10), reading: Number(payload.max_reading ?? 10), homework: Number(payload.max_homework ?? 10), participation: Number(payload.max_participation ?? 10), finalExam: Number(payload.max_finalExam ?? 60) };
        delete payload.max_tasks; delete payload.max_reading; delete payload.max_homework; delete payload.max_participation; delete payload.max_finalExam;
      }
      if (kind === "bus-routes" && typeof payload.stopsText === "string") {
        payload.stops = payload.stopsText.split(",").map((name, index) => ({ name: name.trim(), order: index + 1 })).filter((item) => item.name);
        delete payload.stopsText;
      }
      if (kind === "buses") payload.capacity = Number(payload.capacity || 40);
      if (kind === "finance/transactions") { payload.kind ||= "expense"; payload.amount = Number(payload.amount); payload.date ||= todayLocal(); }
      if (kind === "finance/invoices") { payload.amount = Number(payload.amount); payload.dueDate ||= todayLocal(); payload.academicYear ||= academicYearFor(); payload.term ||= currentTermLabel(); }
      const result = await createSchoolRecord(kind, payload);
      setForm({});
      setNotice(result.staff?.employeeId ? (uiLanguage === "ar" ? `تم إنشاء الحساب. الرقم الوظيفي: ${result.staff.employeeId}` : `Account created. Staff ID: ${result.staff.employeeId}`) : result.guardian?.guardianId ? (uiLanguage === "ar" ? `تم إنشاء حساب ولي الأمر. الرقم: ${result.guardian.guardianId}` : `Parent account created. ID: ${result.guardian.guardianId}`) : result.student?.admissionNumber ? (uiLanguage === "ar" ? `تم تسجيل الطالب. الرقم: ${result.student.admissionNumber}` : `Student enrolled. ID: ${result.student.admissionNumber}`) : (uiLanguage === "ar" ? "تم الحفظ بنجاح." : "Saved successfully."));
      await refresh();
    } catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر حفظ هذا السجل." : "Unable to save this record.")); }
    finally { setSaving(false); }
  }

  async function submitMarks(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const components = Object.fromEntries(["tasks", "reading", "homework", "participation", "finalExam"].map((key) => [key, Number(form[`score_${key}`] || 0)]));
      await saveStudentMarks({ exam: form.exam, marks: [{ student: form.student, components, comments: form.comments || "" }] });
      setNotice(uiLanguage === "ar" ? "تم حفظ درجة الطالب." : "Student mark saved."); setForm({}); await refresh();
    } catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر حفظ الدرجة." : "Unable to save mark.")); }
    finally { setSaving(false); }
  }

  async function payInvoice(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const result = await recordInvoicePayment(form.invoice, { amount: Number(form.paymentAmount), paymentMethod: form.paymentMethod || "cash" });
      setNotice(uiLanguage === "ar" ? `تم تسجيل الدفع: ${result.transaction?.reference || ""}` : `Payment recorded: ${result.transaction?.reference || ""}`); setForm({}); await refresh();
    } catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر تسجيل دفع الفاتورة." : "Unable to record invoice payment.")); }
    finally { setSaving(false); }
  }

  async function checkoutVisitor(id) {
    setError(""); setNotice("");
    try { await checkOutVisitor(id, true); setNotice(uiLanguage === "ar" ? "تم تسجيل مغادرة الزائر وإعادة البطاقة." : "Visitor checked out and badge returned."); await refresh(); }
    catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر تسجيل مغادرة الزائر." : "Unable to check out visitor.")); }
  }

  async function toggleUniform(student) {
    const received = !student.uniform?.received;
    setError(""); setNotice("");
    try {
      await api.patch(`/school/students/${student._id}/uniform`, { received, size: uniformSize || student.uniform?.size || "", receivedAt: received ? todayLocal() : null });
      setNotice(uiLanguage === "ar" ? (received ? "تم تسجيل استلام الزي المدرسي." : "تم إلغاء تسجيل استلام الزي.") : (received ? "Uniform marked as received." : "Uniform marked as not received."));
      await refresh();
    } catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر تحديث حالة الزي." : "Unable to update uniform status.")); }
  }

  async function toggleStudentAttendanceMethod(method) {
    const active = data.attendanceSettings?.enabledMethods || ["MANUAL"];
    const next = active.includes(method) ? active.filter((item) => item !== method) : [...active, method];
    if (!next.length) { setError(uiLanguage === "ar" ? "يجب أن تبقى طريقة واحدة على الأقل لتسجيل حضور الطلاب مفعّلة." : "At least one student attendance method must stay enabled."); return; }
    try { await saveAttendanceMethods(next); setData((current) => ({ ...current, attendanceSettings: { enabledMethods: next } })); }
    catch (err) { setError(err.response?.data?.message || (uiLanguage === "ar" ? "تعذّر تحديث طرق تسجيل الحضور." : "Unable to update attendance methods.")); }
  }

  if (!canAccess) return <p>{uiLanguage === "ar" ? "الوصول إلى نظام المدرسة غير متاح لدور هذا الحساب." : "School access is not available for this account role."}</p>;
  const stageOptions = data.stages.filter((stage) => stage.active).map((stage) => ({ value: stage._id, label: stage.name }));
  const classOptions = data.classes.filter((item) => item.active).map((item) => ({ value: item._id, label: `${item.stage?.name || ""} · ${item.name} ${item.section} · ${item.academicYear}` }));
  const guardianOptions = data.guardians.map((item) => ({ value: item._id, label: `${item.fullName} · ${item.phone}` }));
  const teacherOptions = data.teachers.map((item) => ({ value: item._id, label: `${item.name} · ${item.employeeId}` }));
  const supervisorOptions = data.supervisors.map((item) => ({ value: item._id, label: `${item.name} · ${item.employeeId}` }));
  const subjectOrder = ["AR", "EN", "CHEM", "PHYS", "ISL", "SOC", "MUS", "PE", "MATH", "SCI", "BIO"];
  const subjectOptions = [...data.subjects].sort((a, b) => { const ai = subjectOrder.indexOf(a.code); const bi = subjectOrder.indexOf(b.code); return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi); }).map((item) => ({ value: item._id, label: `${uiLanguage === "ar" ? (item.nameAr || item.name) : (item.nameEn || item.name)} · ${item.code}` }));
  const studentOptions = data.students.map((item) => ({ value: item._id, label: `${item.firstName} ${item.lastName} · ${item.admissionNumber}` }));
  const examOptions = data.exams.map((item) => ({ value: item._id, label: `${item.name} · ${item.classroom?.name || ""} · ${displayPeriod(item.periodLabel || item.term, uiLanguage)}` }));
  const selectedExam = data.exams.find((item) => item._id === form.exam);
  const legacyMax = Number(selectedExam?.maxMarks || 100); const selectedMaxima = selectedExam?.assessmentComponents || { tasks: Math.round(legacyMax*0.1), reading: Math.round(legacyMax*0.1), homework: Math.round(legacyMax*0.1), participation: Math.round(legacyMax*0.1), finalExam: legacyMax-Math.round(legacyMax*0.4) };
  const academicStartYear = Number(String(form.academicYear || "").match(/\d{4}/)?.[0] || new Date().getFullYear()); const schoolMonths = [9,10,11,12,1,2,3,4,5,6]; const monthOptions = schoolMonths.map((month) => ({ value: String(month).padStart(2, "0"), label: `${new Intl.DateTimeFormat(uiLanguage, { month: "long" }).format(new Date(2026, month - 1, 1))} ${month >= 9 ? academicStartYear : academicStartYear + 1}` }));
  const termCount = Number(form.termsPerYear || 3); const periodOptions = form.periodType === "monthly" ? monthOptions : Array.from({ length: termCount }, (_, index) => ({ value: `Term ${index + 1}`, label: `${uiLanguage === "ar" ? "\u0627\u0644\u0641\u0635\u0644" : "Term"} ${index + 1}` }));
  const assessmentTotal = ["tasks", "reading", "homework", "participation", "finalExam"].reduce((sum, key) => sum + Number(form[`max_${key === "finalExam" ? "finalExam" : key}`] ?? ({tasks:10,reading:10,homework:10,participation:10,finalExam:60}[key])), 0);
  const totalEntered = ["tasks", "reading", "homework", "participation", "finalExam"].reduce((sum, key) => sum + Number(form[`score_${key}`] || 0), 0);
  const totalPossible = Object.values(selectedMaxima).reduce((sum, value) => sum + Number(value || 0), 0);
  const busOptions = data.buses.map((item) => ({ value: item._id, label: `${item.busNumber} · ${item.plateNumber}` }));
  const routeOptions = data.busRoutes.map((item) => ({ value: item._id, label: item.name }));
  const driverOptions = data.drivers.map((item) => ({ value: item._id, label: `${item.name} · ${item.employeeId}` }));
  const busSupervisorOptions = data.busSupervisors.map((item) => ({ value: item._id, label: `${item.name} · ${item.employeeId}` }));
  const invoiceOptions = data.invoices.filter((item) => ["unpaid", "part_paid"].includes(item.status)).map((item) => ({ value: item._id, label: `${item.invoiceNumber} · ${item.student?.firstName} ${item.student?.lastName} · ${item.currency} ${item.amount - item.paidAmount}` }));
  const managementPanels = ["overview", "stages", "classes", "students", "guardians", "teachers", "supervisors", "staff", "subjects", "assignments"];
  const academicRoles = ["admin", "school_admin", "vice_principal", "teacher", "supervisor"];
  const visiblePanels = panelNames.filter(([id]) => {
    if (role === "nurse") return ["nursing", "registers"].includes(id);
    if (id === "nursing") return ["admin", "school_admin", "vice_principal"].includes(role);
    if (id === "admins") return role === "admin";
    if (managementPanels.includes(id)) return canManage;
    if (["timetable", "exams", "marks"].includes(id)) return academicRoles.includes(role);
    if (id === "attendance") return ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "receptionist", "security"].includes(role);
    if (id === "registers") return ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor"].includes(role);
    if (id === "transport") return ["admin", "school_admin", "vice_principal", "transport_manager", "bus_supervisor", "driver"].includes(role);
    if (id === "finance" || id === "sap") return ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"].includes(role);
    if (id === "visitors") return ["admin", "school_admin", "vice_principal", "receptionist", "security"].includes(role);
    if (id === "payments") return ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager", "parent"].includes(role);
    if (id === "announcements") return true;
    if (id === "posts") return true;
    if (id === "tests") return true;
    if (id === "calendar") return true;
    if (id === "behavior") return ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor", "parent"].includes(role);
    if (id === "documents") return true;
    if (id === "audit-log") return ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"].includes(role);
    if (id === "chat") return true;
    if (id === "facilities") return true;
    return true;
  });

  const openPanel = (id) => { setPanel(id); setForm({}); setNotice(""); setError(""); setNavOpen(false); };
  return <section className="mgmt-layout">
    <button type="button" className="nav-toggle" aria-expanded={navOpen} onClick={() => setNavOpen((v) => !v)}>{navOpen ? <X size={18} /> : <Menu size={18} />} {uiLanguage === "ar" ? "أقسام المدرسة" : "School sections"}</button>
    <aside className={navOpen ? "mgmt-sidebar open" : "mgmt-sidebar"}>
      <nav aria-label={uiLanguage === "ar" ? "أقسام المدرسة" : "School sections"}>{visiblePanels.map(([id, label, labelAr]) => { const { Icon } = sectionTheme(id); return (
        <button key={id} type="button" onClick={() => openPanel(id)} style={sectionStyle(id)} className={panel === id ? "side-nav-item active" : "side-nav-item"} aria-current={panel === id ? "page" : undefined}><span className="side-nav-icon"><Icon size={18} /></span><span>{uiLanguage === "ar" ? labelAr : label}</span></button>); })}</nav>
    </aside>
    <div className="mgmt-main" style={sectionStyle(panel)}>
    <SchoolBrandBanner />
    {panel !== "overview" && (() => { const current = panelNames.find(([id]) => id === panel); const { Icon } = sectionTheme(panel); return current ? <header className="section-header"><span className="section-header-icon"><Icon size={26} /></span><h2>{uiLanguage === "ar" ? current[2] : current[1]}</h2></header> : null; })()}
    <header className="mgmt-header"><h2>{uiLanguage === "ar" ? "إدارة المدرسة" : "School Management"}</h2><p>{uiLanguage === "ar" ? "إنشاء المراحل والفصول، وتسجيل الطلاب وأولياء الأمور والموظفين، وتوزيع المواد على المعلمين." : "Create stages and classes, enroll students, register guardians and staff, and assign subjects."}</p></header>
    {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
    {notice && <p role="status" style={{ color: "#15803d" }}>{notice}</p>}
    {loading ? <p>{uiLanguage === "ar" ? "جارٍ تحميل بيانات المدرسة..." : "Loading school data..."}</p> : <>
      {panel === "overview" && <div className="stat-grid">
        {[["stages", uiLanguage === "ar" ? "المراحل" : "Stages", data.dashboard.stages], ["classes", uiLanguage === "ar" ? "الفصول" : "Classes", data.dashboard.classes], ["students", uiLanguage === "ar" ? "الطلاب" : "Students", data.dashboard.students], ["guardians", uiLanguage === "ar" ? "أولياء الأمور" : "Guardians", data.dashboard.guardians], ["teachers", uiLanguage === "ar" ? "المعلمون" : "Teachers", data.dashboard.teachers], ["supervisors", uiLanguage === "ar" ? "المشرفون" : "Supervisors", data.dashboard.supervisors], ["subjects", uiLanguage === "ar" ? "المواد" : "Subjects", data.dashboard.subjects]].map(([id, label, count]) => { const { Icon } = sectionTheme(id); return (
          <div key={id} className="stat-card" style={sectionStyle(id)}><span className="stat-icon"><Icon size={20} /></span><small>{label}</small><div className="stat-value">{count ?? 0}</div></div>); })}
      </div>}
      {panel === "overview" && <section className="home-modules"><header><h3>{uiLanguage === "ar" ? "أقسام المدرسة" : "School sections"}</h3><p>{uiLanguage === "ar" ? "افتح قسمًا من هنا، أو استخدم القائمة الجانبية." : "Open a section from here or use the side menu."}</p></header><div className="home-module-grid">{visiblePanels.filter(([id]) => id !== "overview").map(([id, label, labelAr]) => { const { Icon } = sectionTheme(id); return <button key={id} type="button" className="home-module-card" style={sectionStyle(id)} onClick={() => openPanel(id)}><span className="module-icon"><Icon size={24} /></span><strong>{uiLanguage === "ar" ? labelAr : label}</strong><span>{uiLanguage === "ar" ? "افتح القسم" : "Open section"}</span></button>; })}</div></section>}
      {panel === "overview" && <p>{uiLanguage === "ar" ? "أسطول الحافلات" : "Bus fleet"}: {data.dashboard.buses || 0} · {uiLanguage === "ar" ? "الزوار الموجودون داخل المدرسة حاليًا" : "Visitors currently inside"}: {data.dashboard.visitorsInside || 0} · {uiLanguage === "ar" ? "الفواتير غير المدفوعة" : "Unpaid invoices"}: {data.dashboard.unpaidInvoices || 0}</p>}
      {panel === "stages" && <><form onSubmit={(e) => submit(e, "stages")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم المرحلة" : "Stage name"} name="name" value={form.name || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الرمز" : "Code"} name="code" value={form.code || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الترتيب" : "Order"} name="order" type="number" value={form.order || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الوصف" : "Description"} name="description" value={form.description || ""} onChange={setValue} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{saving ? (uiLanguage === "ar" ? "جارٍ الحفظ..." : "Saving...") : (uiLanguage === "ar" ? "إضافة مرحلة" : "Add stage")}</button>
      </form><Records records={data.stages} columns={[[uiLanguage === "ar" ? "الترتيب" : "Order", (x) => x.order], [uiLanguage === "ar" ? "المرحلة" : "Stage", (x) => x.name], [uiLanguage === "ar" ? "الرمز" : "Code", (x) => x.code], [uiLanguage === "ar" ? "الحالة" : "Status", (x) => x.active ? (uiLanguage === "ar" ? "نشطة" : "Active") : (uiLanguage === "ar" ? "غير نشطة" : "Inactive")]]} /></>}
      {panel === "classes" && <><form onSubmit={(e) => submit(e, "classes")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "المرحلة" : "Stage"} name="stage" value={form.stage || ""} onChange={setValue} options={stageOptions} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم الفصل" : "Grade / class name"} name="name" value={form.name || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الشعبة" : "Section"} name="section" value={form.section || "A"} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "العام الدراسي (مثال: 2026-2027)" : "Academic year (e.g. 2026-2027)"} name="academicYear" value={form.academicYear || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "رقم القاعة" : "Room"} name="room" value={form.room || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "السعة القصوى" : "Capacity"} name="capacity" type="number" value={form.capacity || "30"} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "مشرف الفصل (اختياري)" : "Class supervisor (optional)"} name="supervisor" value={form.supervisor || ""} onChange={setValue} options={supervisorOptions.filter((x) => data.staff.some((s) => s._id === x.value && s.role === "supervisor"))} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "مشرف الطابق (اختياري)" : "Floor supervisor (optional)"} name="floorSupervisor" value={form.floorSupervisor || ""} onChange={setValue} options={supervisorOptions.filter((x) => data.staff.some((s) => s._id === x.value && s.role === "floor_supervisor"))} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "إضافة فصل" : "Add class"}</button>
      </form><Records records={data.classes} columns={[[uiLanguage === "ar" ? "المرحلة" : "Stage", (x) => x.stage?.name], [uiLanguage === "ar" ? "الفصل" : "Class", (x) => `${x.name} · ${x.section}`], [uiLanguage === "ar" ? "العام الدراسي" : "Academic year", (x) => x.academicYear], [uiLanguage === "ar" ? "معلم الفصل" : "Class teacher", (x) => x.classTeacher?.name], [uiLanguage === "ar" ? "المشرف" : "Supervisor", (x) => x.supervisor?.name], [uiLanguage === "ar" ? "السعة القصوى" : "Capacity", (x) => x.capacity]]} /></>}
      {panel === "students" && <><form onSubmit={(e) => submit(e, "students")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "رقم القبول (يُنشأ تلقائيًا إذا تُرك فارغًا)" : "Admission number (generated if blank)"} name="admissionNumber" value={form.admissionNumber || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الاسم الأول" : "First name"} name="firstName" value={form.firstName || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الاسم الأوسط" : "Middle name"} name="middleName" value={form.middleName || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم العائلة" : "Last name"} name="lastName" value={form.lastName || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "تاريخ الميلاد" : "Date of birth"} name="dateOfBirth" type="date" value={form.dateOfBirth || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "النوع" : "Gender"} name="gender" value={form.gender || "unspecified"} onChange={setValue} options={["female", "male", "unspecified"].map((value) => ({ value, label: enumLabel(value, uiLanguage) }))} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الفصل" : "Class"} name="classroom" value={form.classroom || ""} onChange={setValue} options={classOptions} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "أولياء الأمور (يمكن اختيار أكثر من واحد)" : "Guardians (select multiple)"} name="guardians" value={form.guardians || []} onChange={setValue} options={guardianOptions} multiple />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "العنوان" : "Address"} name="address" value={form.address || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "ملاحظات طبية" : "Medical notes"} name="medicalNotes" value={form.medicalNotes || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "استلم الزي المدرسي؟" : "Uniform received?"} name="uniformReceived" value={form.uniformReceived || "no"} onChange={setValue} options={[{ value: "no", label: uiLanguage === "ar" ? "لا، لم يستلم" : "No" }, { value: "yes", label: uiLanguage === "ar" ? "نعم، استلم" : "Yes" }]} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "مقاس الزي" : "Uniform size"} name="uniformSize" value={form.uniformSize || ""} onChange={setValue} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "تسجيل الطالب" : "Enroll student"}</button>
      </form>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", marginBlock: 12 }}>
        <label className="field-label">{uiLanguage === "ar" ? "حالة المصاريف" : "Fees status"}
          <select value={feesFilter} onChange={(e) => setFeesFilter(e.target.value)} style={{ padding: 9, border: "1px solid #cbd5e1", borderRadius: 6 }}>
            <option value="all">{uiLanguage === "ar" ? "الكل" : "All"}</option>
            <option value="paid">{uiLanguage === "ar" ? "دفع بالكامل" : "Paid in full"}</option>
            <option value="partial">{uiLanguage === "ar" ? "دفع جزئيًا" : "Partially paid"}</option>
            <option value="unpaid">{uiLanguage === "ar" ? "لم يدفع" : "Unpaid"}</option>
            <option value="no_invoice">{uiLanguage === "ar" ? "لا توجد فاتورة" : "No invoice yet"}</option>
          </select></label>
        <label className="field-label">{uiLanguage === "ar" ? "الزي المدرسي" : "School uniform"}
          <select value={uniformFilter} onChange={(e) => setUniformFilter(e.target.value)} style={{ padding: 9, border: "1px solid #cbd5e1", borderRadius: 6 }}>
            <option value="all">{uiLanguage === "ar" ? "الكل" : "All"}</option>
            <option value="received">{uiLanguage === "ar" ? "استلم الزي" : "Received"}</option>
            <option value="not_received">{uiLanguage === "ar" ? "لم يستلم الزي" : "Not received"}</option>
          </select></label>
        <label className="field-label">{uiLanguage === "ar" ? "مقاس الزي عند التسجيل" : "Uniform size when marking"}
          <input value={uniformSize} onChange={(e) => setUniformSize(e.target.value)} placeholder={uiLanguage === "ar" ? "مثال: M أو 12" : "e.g. M or 12"} style={{ padding: 9, border: "1px solid #cbd5e1", borderRadius: 6 }} /></label>
        <span>{uiLanguage === "ar" ? "المصاريف تُحسب تلقائيًا من فواتير الطالب في قسم المحاسبة." : "Fees are calculated automatically from the student's invoices in Accounting."}</span>
      </div>
      <Records records={data.students.filter((x) => (feesFilter === "all" || (x.feesStatus || "no_invoice") === feesFilter) && (uniformFilter === "all" || (uniformFilter === "received") === Boolean(x.uniform?.received)))} columns={[[uiLanguage === "ar" ? "الصورة" : "Photo", (x) => <ProfilePhoto imagePath={"/school/profile-photos/students/"+x._id} uploadPath={"/school/profile-photos/students/"+x._id} name={x.firstName} canUpload={canManage} size={56}/>], [uiLanguage === "ar" ? "رقم القبول" : "Admission no.", (x) => x.admissionNumber], [uiLanguage === "ar" ? "الطالب" : "Student", (x) => `${x.firstName} ${x.lastName}`], [uiLanguage === "ar" ? "المرحلة" : "Stage", (x) => x.stage?.name], [uiLanguage === "ar" ? "الفصل" : "Class", (x) => `${x.classroom?.name || ""} ${x.classroom?.section || ""}`], [uiLanguage === "ar" ? "المصاريف" : "Fees", (x) => x.feesStatus === "paid" ? (uiLanguage === "ar" ? "✅ دفع بالكامل" : "✅ Paid in full") : x.feesStatus === "partial" ? (uiLanguage === "ar" ? `🟡 دفع جزئيًا (المتبقي ${x.feesRemaining})` : `🟡 Partial (remaining ${x.feesRemaining})`) : x.feesStatus === "unpaid" ? (uiLanguage === "ar" ? `🔴 لم يدفع (${x.feesRemaining})` : `🔴 Unpaid (${x.feesRemaining})`) : (uiLanguage === "ar" ? "لا توجد فاتورة" : "No invoice")], [uiLanguage === "ar" ? "الزي المدرسي" : "Uniform", (x) => x.uniform?.received ? (uiLanguage === "ar" ? `✅ استلم${x.uniform.size ? ` (${x.uniform.size})` : ""}${x.uniform.receivedAt ? ` · ${new Date(x.uniform.receivedAt).toLocaleDateString(uiLanguage)}` : ""}` : `✅ Received${x.uniform.size ? ` (${x.uniform.size})` : ""}`) : (uiLanguage === "ar" ? "❌ لم يستلم" : "❌ Not received")], [uiLanguage === "ar" ? "إجراء الزي" : "Uniform action", (x) => <button type="button" onClick={() => toggleUniform(x)}>{x.uniform?.received ? (uiLanguage === "ar" ? "إلغاء الاستلام" : "Undo received") : (uiLanguage === "ar" ? "تسجيل استلام الزي" : "Mark uniform received")}</button>], [uiLanguage === "ar" ? "الحالة" : "Status", (x) => enumLabel(x.status, uiLanguage)]]} /></>}
      {panel === "guardians" && <><form onSubmit={(e) => submit(e, "guardians")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الاسم الكامل" : "Full name"} name="fullName" value={form.fullName || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "صلة القرابة" : "Relationship"} name="relationship" value={form.relationship || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الهاتف" : "Phone"} name="phone" value={form.phone || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "هاتف إضافي" : "Secondary phone"} name="secondaryPhone" value={form.secondaryPhone || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "البريد الإلكتروني (لتسجيل دخول ولي الأمر)" : "Email (parent login)"} name="email" type="email" value={form.email || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "كلمة المرور المؤقتة (10 أحرف أو أكثر)" : "Initial password (10+ characters)"} name="password" type="password" value={form.password || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "العنوان" : "Address"} name="address" value={form.address || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "المهنة" : "Occupation"} name="occupation" value={form.occupation || ""} onChange={setValue} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "تسجيل ولي الأمر" : "Register guardian"}</button>
      </form><Records records={data.guardians} columns={[[uiLanguage === "ar" ? "الاسم" : "Name", (x) => x.fullName], [uiLanguage === "ar" ? "صلة القرابة" : "Relationship", (x) => x.relationship], [uiLanguage === "ar" ? "الهاتف / واتساب" : "Phone / WhatsApp", (x) => <PhoneLinks phone={x.phone} language={uiLanguage} />], [uiLanguage === "ar" ? "البريد الإلكتروني" : "Email", (x) => <EmailLink email={x.email} language={uiLanguage} />], [uiLanguage === "ar" ? "الطلاب" : "Students", (x) => x.students?.length]]} /></>}
      {["teachers", "supervisors"].includes(panel) && <><form onSubmit={(e) => submit(e, panel)} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الاسم الكامل" : "Full name"} name="name" value={form.name || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "البريد الإلكتروني" : "Email"} name="email" type="email" value={form.email || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الرقم الوظيفي (يُنشأ تلقائيًا إذا تُرك فارغًا)" : "Staff ID (generated if blank)"} name="employeeId" value={form.employeeId || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "كلمة مرور مؤقتة (10 أحرف أو أكثر)" : "Temporary password (10+ characters)"} name="password" type="password" value={form.password || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "القسم / التخصص" : "Department / specialization"} name="department" value={form.department || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "المسمى الوظيفي" : "Job title"} name="jobTitle" value={form.jobTitle || (panel === "teachers" ? (uiLanguage === "ar" ? "معلم" : "Teacher") : (uiLanguage === "ar" ? "مشرف" : "Supervisor"))} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الهاتف" : "Phone"} name="phone" value={form.phone || ""} onChange={setValue} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "إنشاء الحساب" : "Create account"}</button>
      </form><Records records={panel === "teachers" ? data.teachers : data.supervisors} columns={[[uiLanguage === "ar" ? "الاسم" : "Name", (x) => x.name], [uiLanguage === "ar" ? "الرقم الوظيفي" : "Staff ID", (x) => x.employeeId], [uiLanguage === "ar" ? "القسم" : "Department", (x) => x.department], [uiLanguage === "ar" ? "المسمى الوظيفي" : "Job title", (x) => x.jobTitle], [uiLanguage === "ar" ? "الهاتف / واتساب" : "Phone / WhatsApp", (x) => <PhoneLinks phone={x.phone} language={uiLanguage} />], [uiLanguage === "ar" ? "البريد الإلكتروني" : "Email", (x) => <EmailLink email={x.email} language={uiLanguage} />]]} /></>}
      {panel === "admins" && String(user?.role).toLowerCase() === "admin" && <><form onSubmit={(e) => submit(e, "admins")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الاسم الكامل" : "Full name"} name="name" value={form.name || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "البريد الإلكتروني" : "Email"} name="email" type="email" value={form.email || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الرقم الوظيفي (يُنشأ تلقائيًا إذا تُرك فارغًا)" : "Staff ID (generated if blank)"} name="employeeId" value={form.employeeId || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "كلمة مرور مؤقتة (10 أحرف أو أكثر)" : "Temporary password (10+ characters)"} name="password" type="password" value={form.password || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الهاتف" : "Phone"} name="phone" value={form.phone || ""} onChange={setValue} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "إنشاء مدير مدرسة" : "Create school admin"}</button>
      </form><Records records={data.admins} columns={[[uiLanguage === "ar" ? "الاسم" : "Name", (x) => x.name], [uiLanguage === "ar" ? "الرقم الوظيفي" : "Staff ID", (x) => x.employeeId], [uiLanguage === "ar" ? "الهاتف / واتساب" : "Phone / WhatsApp", (x) => <PhoneLinks phone={x.phone} language={uiLanguage} />], [uiLanguage === "ar" ? "البريد الإلكتروني" : "Email", (x) => <EmailLink email={x.email} language={uiLanguage} />]]} /></>}
      {panel === "subjects" && <><form onSubmit={(e) => submit(e, "subjects")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم المادة" : "Subject name"} name="name" value={form.name || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "رمز المادة" : "Subject code"} name="code" value={form.code || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "المرحلة (اختياري)" : "Stage (optional)"} name="stage" value={form.stage || ""} onChange={setValue} options={stageOptions} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الوصف" : "Description"} name="description" value={form.description || ""} onChange={setValue} />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "إضافة مادة" : "Add subject"}</button>
      </form><Records records={data.subjects} columns={[[uiLanguage === "ar" ? "المادة" : "Subject", (x) => uiLanguage === "ar" ? (x.nameAr || x.name) : (x.nameEn || x.name)], [uiLanguage === "ar" ? "الرمز" : "Code", (x) => x.code], [uiLanguage === "ar" ? "المرحلة" : "Stage", (x) => x.stage?.name]]} /></>}
      {panel === "assignments" && <><form onSubmit={(e) => submit(e, "assignments")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "المعلم" : "Teacher"} name="teacher" value={form.teacher || ""} onChange={setValue} options={teacherOptions} required />
        <Input label={uiLanguage === "ar" ? "المادة الدراسية" : "Subject"} language={uiLanguage} className="subject-select" name="subject" value={form.subject || ""} onChange={setValue} options={subjectOptions} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الفصل" : "Class"} name="classroom" value={form.classroom || ""} onChange={setValue} options={classOptions} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "العام الدراسي" : "Academic year"} name="academicYear" value={form.academicYear || ""} onChange={setValue} required />
        <button disabled={saving} className="btn" style={{ marginTop: 0 }}>{uiLanguage === "ar" ? "تكليف المعلم" : "Assign teacher"}</button>
      </form><Records records={data.assignments} columns={[[uiLanguage === "ar" ? "المعلم" : "Teacher", (x) => x.teacher?.name], [uiLanguage === "ar" ? "المادة" : "Subject", (x) => uiLanguage === "ar" ? (x.subject?.nameAr || x.subject?.name) : (x.subject?.nameEn || x.subject?.name)], [uiLanguage === "ar" ? "الفصل" : "Class", (x) => `${x.classroom?.name || ""} ${x.classroom?.section || ""}`], [uiLanguage === "ar" ? "العام" : "Year", (x) => x.academicYear]]} /></>}
      {panel === "staff" && <><form onSubmit={(e) => submit(e, "staff")} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الاسم" : "Name"} name="name" value={form.name || ""} onChange={setValue} required /><Input language={uiLanguage} label={uiLanguage === "ar" ? "البريد الإلكتروني" : "Email"} name="email" type="email" value={form.email || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الدور" : "Role"} name="role" value={form.role || "teacher"} onChange={setValue} options={["vice_principal","teacher","supervisor","floor_supervisor","transport_manager","bus_supervisor","driver","accountant","accounting_manager","receptionist","security","cleaner","nurse"].map((x) => ({value:x,label:enumLabel(x, uiLanguage)}))} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الرقم الوظيفي (يُنشأ تلقائيًا إذا تُرك فارغًا)" : "Staff ID (auto if blank)"} name="employeeId" value={form.employeeId || ""} onChange={setValue} /><Input language={uiLanguage} label={uiLanguage === "ar" ? "كلمة مرور مؤقتة (10 أحرف أو أكثر)" : "Temporary password (10+ chars)"} name="password" type="password" value={form.password || ""} onChange={setValue} required />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "القسم" : "Department"} name="department" value={form.department || ""} onChange={setValue} /><Input language={uiLanguage} label={uiLanguage === "ar" ? "التخصصات (افصل بينها بفواصل)" : "Specialties (comma separated)"} name="specialties" value={form.specialties || ""} onChange={setValue} />
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الهاتف" : "Phone"} name="phone" value={form.phone || ""} onChange={setValue} /><button disabled={saving} className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "إنشاء حساب موظف" : "Create staff account"}</button>
      </form><Records records={data.staff} columns={[[uiLanguage === "ar" ? "الاسم" : "Name",x=>x.name],[uiLanguage === "ar" ? "الرقم" : "ID",x=>x.employeeId],[uiLanguage === "ar" ? "الدور" : "Role",x=>enumLabel(x.role, uiLanguage)],[uiLanguage === "ar" ? "القسم" : "Department",x=>x.department],[uiLanguage === "ar" ? "التخصصات" : "Specialties",x=>x.specialties?.join(", ")],[uiLanguage === "ar" ? "الهاتف / واتساب" : "Phone / WhatsApp",x=><PhoneLinks phone={x.phone} language={uiLanguage}/>],[uiLanguage === "ar" ? "البريد الإلكتروني" : "Email",x=><EmailLink email={x.email} language={uiLanguage}/>]]}/></>}
      {panel === "timetable" && <><form onSubmit={(e)=>submit(e,"timetable")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الفصل" : "Class"} name="classroom" value={form.classroom||""} onChange={setValue} options={classOptions} required/><Input label={uiLanguage === "ar" ? "المادة الدراسية" : "Subject"} language={uiLanguage} className="subject-select" name="subject" value={form.subject||""} onChange={setValue} options={subjectOptions} required/>
        {canManage&&<Input language={uiLanguage} label={uiLanguage === "ar" ? "المعلم" : "Teacher"} name="teacher" value={form.teacher||""} onChange={setValue} options={teacherOptions} required/>}<Input language={uiLanguage} label={uiLanguage === "ar" ? "العام الدراسي" : "Academic year"} name="academicYear" value={form.academicYear||""} onChange={setValue} required/>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "اليوم" : "Day"} name="dayOfWeek" value={form.dayOfWeek||"Monday"} onChange={setValue} options={["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(x=>({value:x,label:enumLabel(x, uiLanguage)}))} required/>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "وقت البدء" : "Start"} name="startTime" type="time" value={form.startTime||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "وقت الانتهاء" : "End"} name="endTime" type="time" value={form.endTime||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "رقم القاعة" : "Room"} name="room" value={form.room||""} onChange={setValue}/><button disabled={saving} className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "إضافة حصة" : "Add lesson"}</button>
      </form><Records records={data.timetable} columns={[[uiLanguage === "ar" ? "اليوم" : "Day",x=>enumLabel(x.dayOfWeek, uiLanguage)],[uiLanguage === "ar" ? "الوقت" : "Time",x=>`${x.startTime}–${x.endTime}`],[uiLanguage === "ar" ? "الفصل" : "Class",x=>x.classroom?.name],[uiLanguage === "ar" ? "المادة" : "Subject",x=>uiLanguage === "ar" ? (x.subject?.nameAr || x.subject?.name) : (x.subject?.nameEn || x.subject?.name)],[uiLanguage === "ar" ? "المعلم" : "Teacher",x=>x.teacher?.name],[uiLanguage === "ar" ? "رقم القاعة" : "Room",x=>x.room]]}/></>}
      {panel === "exams" && <><form onSubmit={(e)=>submit(e,"exams")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم الامتحان" : "Exam name"} name="name" value={form.name||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الفصل" : "Class"} name="classroom" value={form.classroom||""} onChange={setValue} options={classOptions} required/><Input label={uiLanguage === "ar" ? "المادة الدراسية" : "Subject"} language={uiLanguage} className="subject-select" name="subject" value={form.subject||""} onChange={setValue} options={subjectOptions} required/>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "العام الدراسي" : "Academic year"} name="academicYear" value={form.academicYear||""} onChange={setValue} required/>
        <Input label={uiLanguage === "ar" ? "\u0646\u0638\u0627\u0645 \u0627\u0644\u0641\u062a\u0631\u0629" : "Period type"} language={uiLanguage} className="period-select" name="periodType" value={form.periodType||"term"} onChange={(name,value)=>{setValue(name,value);setValue("periodLabel",value==="monthly"?"09":"Term 1");}} options={[{value:"monthly",label:uiLanguage==="ar"?"\u0634\u0647\u0631\u064a":"Monthly"},{value:"term",label:uiLanguage==="ar"?"\u0641\u0635\u0644 \u062f\u0631\u0627\u0633\u064a":"Term"}]}/>
        {form.periodType!=="monthly"&&<Input label={uiLanguage==="ar"?"\u0639\u062f\u062f \u0627\u0644\u0641\u0635\u0648\u0644":"Terms per year"} language={uiLanguage} className="period-select" name="termsPerYear" value={form.termsPerYear||"3"} onChange={(name,value)=>{setValue(name,value);setValue("periodLabel","Term 1");}} options={[2,3].map((count)=>({value:String(count),label:String(count)}))}/>}
        <Input label={form.periodType==="monthly"?(uiLanguage==="ar"?"\u0627\u0644\u0634\u0647\u0631":"Month"):(uiLanguage==="ar"?"\u0627\u0644\u0641\u0635\u0644 \u0627\u0644\u062f\u0631\u0627\u0633\u064a":"Term")} language={uiLanguage} className="period-select" name="periodLabel" value={form.periodLabel||(form.periodType==="monthly"?"01":"Term 1")} onChange={setValue} options={periodOptions} required/>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "تاريخ الامتحان" : "Exam date"} name="examDate" type="date" value={form.examDate||todayLocal()} onChange={setValue} required/>
        <Input language={uiLanguage} label={uiLanguage === "ar" ? "الدرجة القصوى للمهام" : "Max tasks"} name="max_tasks" type="number" value={form.max_tasks??"10"} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الدرجة القصوى للقراءة" : "Max reading"} name="max_reading" type="number" value={form.max_reading??"10"} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الدرجة القصوى للواجب" : "Max homework"} name="max_homework" type="number" value={form.max_homework??"10"} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الدرجة القصوى للمشاركة الصفية" : "Max class participation"} name="max_participation" type="number" value={form.max_participation??"10"} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الدرجة القصوى للامتحان النهائي" : "Max final exam"} name="max_finalExam" type="number" value={form.max_finalExam??"60"} onChange={setValue} required/>
        <small>{uiLanguage==="ar"?"\u064a\u062c\u0628 \u0623\u0646 \u064a\u0633\u0627\u0648\u064a \u0645\u062c\u0645\u0648\u0639 \u0627\u0644\u062d\u062f\u0648\u062f 100":"Assessment maxima must total 100"}: {assessmentTotal}/100</small><button disabled={saving||assessmentTotal!==100} className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "إنشاء امتحان" : "Create exam"}</button>
      </form><Records records={data.exams} columns={[[uiLanguage === "ar" ? "الامتحان" : "Exam",x=>x.name],[uiLanguage === "ar" ? "الفصل" : "Class",x=>x.classroom?.name],[uiLanguage === "ar" ? "المادة" : "Subject",x=>uiLanguage === "ar" ? (x.subject?.nameAr || x.subject?.name) : (x.subject?.nameEn || x.subject?.name)],[uiLanguage === "ar" ? "الفترة" : "Period",x=>displayPeriod(x.periodLabel||x.term, uiLanguage)],[uiLanguage === "ar" ? "التاريخ" : "Date",x=>new Date(x.examDate).toLocaleDateString(uiLanguage)],[uiLanguage === "ar" ? "الحد الأقصى" : "Maximum",x=>x.maxMarks]]}/></>}

      {panel === "marks" && <><form onSubmit={submitMarks} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "الامتحان" : "Exam"} name="exam" value={form.exam||""} onChange={setValue} options={examOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الطالب" : "Student"} name="student" value={form.student||""} onChange={setValue} options={studentOptions} required/><Input label={`${uiLanguage === "ar" ? "المهام" : "Tasks"} (${uiLanguage === "ar" ? "الحد الأقصى" : "max"} ${selectedMaxima.tasks})`} name="score_tasks" type="number" value={form.score_tasks??"0"} onChange={setValue} required/><Input label={`${uiLanguage === "ar" ? "القراءة" : "Reading"} (${uiLanguage === "ar" ? "الحد الأقصى" : "max"} ${selectedMaxima.reading})`} name="score_reading" type="number" value={form.score_reading??"0"} onChange={setValue} required/><Input label={`${uiLanguage === "ar" ? "الواجب" : "Homework"} (${uiLanguage === "ar" ? "الحد الأقصى" : "max"} ${selectedMaxima.homework})`} name="score_homework" type="number" value={form.score_homework??"0"} onChange={setValue} required/><Input label={`${uiLanguage === "ar" ? "المشاركة الصفية" : "Class participation"} (${uiLanguage === "ar" ? "الحد الأقصى" : "max"} ${selectedMaxima.participation})`} name="score_participation" type="number" value={form.score_participation??"0"} onChange={setValue} required/><Input label={`${uiLanguage === "ar" ? "الامتحان النهائي" : "Final exam"} (${uiLanguage === "ar" ? "الحد الأقصى" : "max"} ${selectedMaxima.finalExam})`} name="score_finalExam" type="number" value={form.score_finalExam??"0"} onChange={setValue} required/><strong>{uiLanguage === "ar" ? "المجموع" : "Total"}: {totalEntered} / {totalPossible} ({totalPossible?((totalEntered/totalPossible)*100).toFixed(1):0}%)</strong><Input language={uiLanguage} label={uiLanguage === "ar" ? "تعليق" : "Comment"} name="comments" value={form.comments||""} onChange={setValue}/><button disabled={saving||!selectedExam} className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "حفظ الدرجة" : "Save mark"}</button></form><Records records={data.marks} highlightFailures columns={[[uiLanguage === "ar" ? "الطالب" : "Student",x=>`${x.student?.firstName||""} ${x.student?.lastName||""}`],[uiLanguage === "ar" ? "الامتحان" : "Exam",x=>x.exam?.name],[uiLanguage === "ar" ? "المهام" : "Tasks",x=>x.components?.tasks], [uiLanguage === "ar" ? "القراءة" : "Reading",x=>x.components?.reading], [uiLanguage === "ar" ? "الواجب" : "Homework",x=>x.components?.homework], [uiLanguage === "ar" ? "المشاركة الصفية" : "Class participation",x=>x.components?.participation], [uiLanguage === "ar" ? "الامتحان النهائي" : "Final exam",x=>x.components?.finalExam], [uiLanguage === "ar" ? "المجموع" : "Total",x=>x.marks],["%",x=>x.percentage],[uiLanguage === "ar" ? "التقدير" : "Grade",x=>x.letterGrade],[uiLanguage==="ar"?"\u0627\u0644\u0646\u062a\u064a\u062c\u0629":"Result",x=>Number(x.percentage)>=50?(uiLanguage==="ar"?"\u0646\u0627\u062c\u062d":"Passed"):(uiLanguage==="ar"?"\u0631\u0627\u0633\u0628":"Failed")]]}/></>}
      {panel === "attendance" && <><form onSubmit={async(e)=>{e.preventDefault();setSaving(true);setError("");try{const entries=data.students.filter(x=>String(x.classroom?._id||x.classroom)===String(form.classroom)).map(x=>({student:x._id,status:form[`status_${x._id}`]||"Present"}));if(!entries.length)throw new Error(uiLanguage === "ar" ? "لا توجد قائمة طلاب محمّلة لهذا الفصل." : "No students are loaded for this class.");await api.post("/school/student-attendance/roll-call",{classroom:form.classroom,date:form.date||todayLocal(),entries});setNotice(uiLanguage === "ar" ? `تم حفظ الحضور لعدد ${entries.length} طالبًا.` : `Attendance saved for ${entries.length} students.`);await refresh();}catch(err){setError(err.response?.data?.message||err.message||(uiLanguage === "ar" ? "تعذّر حفظ كشف الحضور." : "Unable to save roll call."))}finally{setSaving(false)}}} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "الفصل" : "Class"} name="classroom" value={form.classroom||""} onChange={setValue} options={classOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "التاريخ" : "Date"} name="date" type="date" value={form.date||todayLocal()} onChange={setValue}/><button type="button" className="btn btn-secondary" style={{marginTop:0}} onClick={()=>setForm(x=>({...x,attendanceClass:x.classroom}))}>{uiLanguage === "ar" ? "اختر الفصل" : "Choose class list"}</button><button disabled={saving} className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "حفظ كشف الحضور" : "Save roll call"}</button></form>{form.attendanceClass&&data.students.filter(x=>String(x.classroom?._id||x.classroom)===String(form.attendanceClass)).map(x=><div key={x._id} style={{display:"flex",justifyContent:"space-between",gap:10,padding:8,borderBottom:"1px solid #ddd"}}><span>{x.admissionNumber} · {x.firstName} {x.lastName}</span><select aria-label={`${uiLanguage === "ar" ? "حالة حضور" : "Attendance status for"} ${x.firstName} ${x.lastName}`} value={form[`status_${x._id}`]||"Present"} onChange={e=>setValue(`status_${x._id}`,e.target.value)}>{["Present","Absent","Late","Excused"].map(s=><option key={s} value={s}>{enumLabel(s, uiLanguage)}</option>)}</select></div>)}<p>{uiLanguage === "ar" ? "تُسجَّل عمليتا الدخول والخروج منفصلتين، ليتسنى للطلاب المغادرة والعودة خلال اليوم الدراسي." : "Entry and exit scans are logged separately so students can leave and return during the day."}</p><Records records={data.attendance} columns={[[uiLanguage === "ar" ? "التاريخ" : "Date",x=>x.date],[uiLanguage === "ar" ? "الطالب" : "Student",x=>`${x.student?.firstName||""} ${x.student?.lastName||""}`],[uiLanguage === "ar" ? "الفصل" : "Class",x=>x.classroom?.name],[uiLanguage === "ar" ? "الحالة" : "Status",x=>enumLabel(x.status, uiLanguage)],[uiLanguage === "ar" ? "الدخول" : "In",x=>x.checkIn&&new Date(x.checkIn).toLocaleTimeString(uiLanguage)],[uiLanguage === "ar" ? "الخروج" : "Out",x=>x.checkOut&&new Date(x.checkOut).toLocaleTimeString(uiLanguage)]]}/>{canManage&&<><h3>{uiLanguage === "ar" ? "طرق التسجيل المفعّلة" : "Enabled registration methods"}</h3>{["MANUAL","BARCODE_QR","HAND_BIOMETRIC","FACE_BIOMETRIC"].map(method=><label key={method} style={{marginInlineEnd:16}}><input type="checkbox" checked={(data.attendanceSettings?.enabledMethods||["MANUAL"]).includes(method)} onChange={()=>toggleStudentAttendanceMethod(method)}/> {enumLabel(method, uiLanguage)}</label>)}</>}</>}
      {panel === "transport" && <><form onSubmit={(e)=>submit(e,"buses")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "رقم الحافلة" : "Bus number"} name="busNumber" value={form.busNumber||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "رقم اللوحة" : "Plate number"} name="plateNumber" value={form.plateNumber||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "السعة القصوى" : "Capacity"} name="capacity" type="number" value={form.capacity||"40"} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "السائق" : "Driver"} name="driver" value={form.driver||""} onChange={setValue} options={driverOptions}/><Input language={uiLanguage} label={uiLanguage === "ar" ? "مشرف الحافلة" : "Bus supervisor"} name="supervisor" value={form.supervisor||""} onChange={setValue} options={busSupervisorOptions}/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المسار" : "Route"} name="route" value={form.route||""} onChange={setValue} options={routeOptions}/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "إضافة حافلة" : "Add bus"}</button></form><form onSubmit={(e)=>submit(e,"bus-routes")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginBlock:12,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم المسار" : "Route name"} name="name" value={form.name||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المنطقة" : "Area"} name="area" value={form.area||""} onChange={setValue}/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المحطات (افصل بينها بفواصل)" : "Stops (comma separated)"} name="stopsText" value={form.stopsText||""} onChange={setValue} required/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "إضافة مسار" : "Add route"}</button></form><form onSubmit={(e)=>submit(e,"transport-assignments")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "الطالب" : "Student"} name="student" value={form.student||""} onChange={setValue} options={studentOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الحافلة" : "Bus"} name="bus" value={form.bus||""} onChange={setValue} options={busOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المسار" : "Route"} name="route" value={form.route||""} onChange={setValue} options={routeOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المحطة" : "Stop"} name="stopName" value={form.stopName||""} onChange={setValue} required/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "تكليف الطالب" : "Assign student"}</button></form><Records records={data.buses} columns={[[uiLanguage === "ar" ? "الحافلة" : "Bus",x=>x.busNumber],[uiLanguage === "ar" ? "اللوحة" : "Plate",x=>x.plateNumber],[uiLanguage === "ar" ? "السعة القصوى" : "Capacity",x=>x.capacity],[uiLanguage === "ar" ? "السائق" : "Driver",x=>x.driver?.name],[uiLanguage === "ar" ? "المشرف" : "Supervisor",x=>x.supervisor?.name],[uiLanguage === "ar" ? "المسار" : "Route",x=>x.route?.name]]}/><Records records={data.transportAssignments} columns={[[uiLanguage === "ar" ? "الطالب" : "Student",x=>`${x.student?.firstName||""} ${x.student?.lastName||""}`],[uiLanguage === "ar" ? "الحافلة" : "Bus",x=>x.bus?.busNumber],[uiLanguage === "ar" ? "المسار" : "Route",x=>x.route?.name],[uiLanguage === "ar" ? "المحطة" : "Stop",x=>x.stopName]]}/></>}
      {panel === "finance" && <><p>{uiLanguage === "ar" ? "الإيرادات" : "Income"}: {data.financeDashboard?.income||0} · {uiLanguage === "ar" ? "المصروفات" : "Expenses"}: {data.financeDashboard?.expenses||0} · {uiLanguage === "ar" ? "المستحقات" : "Receivables"}: {data.financeDashboard?.receivables||0} · {uiLanguage === "ar" ? "الرصيد" : "Balance"}: {data.financeDashboard?.balance||0} · {uiLanguage === "ar" ? "فواتير متأخرة" : "Overdue invoices"}: {data.financeDashboard?.overdueInvoices||0}</p><form onSubmit={(e)=>submit(e,"finance/invoices")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "الطالب" : "Student"} name="student" value={form.student||""} onChange={setValue} options={studentOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "العام" : "Year"} name="academicYear" value={form.academicYear||academicYearFor()} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الفصل الدراسي" : "Term"} name="term" value={form.term||currentTermLabel()} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الوصف" : "Description"} name="description" value={form.description||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المبلغ" : "Amount"} name="amount" type="number" value={form.amount||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "تاريخ الاستحقاق" : "Due date"} name="dueDate" type="date" value={form.dueDate||todayLocal()} onChange={setValue} required/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "إنشاء فاتورة" : "Create invoice"}</button></form><form onSubmit={(e)=>submit(e,"finance/transactions")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,marginBlock:12,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "النوع" : "Type"} name="kind" value={form.kind||"expense"} onChange={setValue} options={["income","expense"].map((value)=>({value,label:enumLabel(value, uiLanguage)}))}/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الفئة" : "Category"} name="category" value={form.category||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الوصف" : "Description"} name="description" value={form.description||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "المبلغ" : "Amount"} name="amount" type="number" value={form.amount||""} onChange={setValue} required/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "تسجيل معاملة" : "Post transaction"}</button></form><form onSubmit={payInvoice} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "الفاتورة" : "Invoice"} name="invoice" value={form.invoice||""} onChange={setValue} options={invoiceOptions} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "مبلغ الدفعة" : "Payment amount"} name="paymentAmount" type="number" value={form.paymentAmount||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "طريقة الدفع" : "Method"} name="paymentMethod" value={form.paymentMethod||"cash"} onChange={setValue} options={["cash","card","bank_transfer","other"].map(x=>({value:x,label:enumLabel(x, uiLanguage)}))}/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "تسجيل الدفعة" : "Record payment"}</button></form><Records records={data.invoices} columns={[[uiLanguage === "ar" ? "الفاتورة" : "Invoice",x=>x.invoiceNumber],[uiLanguage === "ar" ? "الطالب" : "Student",x=>`${x.student?.firstName||""} ${x.student?.lastName||""}`],[uiLanguage === "ar" ? "المبلغ" : "Amount",x=>`${x.currency} ${x.amount}`],[uiLanguage === "ar" ? "المدفوع" : "Paid",x=>x.paidAmount],[uiLanguage === "ar" ? "الحالة" : "Status",x=>enumLabel(x.status, uiLanguage)],[uiLanguage === "ar" ? "الاستحقاق" : "Due",x=>new Date(x.dueDate).toLocaleDateString(uiLanguage)]]}/><Records records={data.transactions} columns={[[uiLanguage === "ar" ? "المرجع" : "Reference",x=>x.reference],[uiLanguage === "ar" ? "النوع" : "Type",x=>enumLabel(x.kind, uiLanguage)],[uiLanguage === "ar" ? "الفئة" : "Category",x=>x.category],[uiLanguage === "ar" ? "الوصف" : "Description",x=>x.description],[uiLanguage === "ar" ? "المبلغ" : "Amount",x=>`${x.currency} ${x.amount}`]]}/></>}
      {panel === "visitors" && <><form onSubmit={(e)=>submit(e,"visitors/check-in")} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10,alignItems:"end"}}><Input language={uiLanguage} label={uiLanguage === "ar" ? "اسم الزائر" : "Visitor name"} name="fullName" value={form.fullName||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الهاتف" : "Phone"} name="phone" value={form.phone||""} onChange={setValue}/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الجهة" : "Organization"} name="organization" value={form.organization||""} onChange={setValue}/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الغرض" : "Purpose"} name="purpose" value={form.purpose||""} onChange={setValue} required/><Input language={uiLanguage} label={uiLanguage === "ar" ? "الموظف المضيف (اختياري)" : "Host employee (optional)"} name="host" value={form.host||""} onChange={setValue}/><button className="btn" style={{marginTop:0}}>{uiLanguage === "ar" ? "تسجيل الزائر / إصدار بطاقة" : "Register visitor / issue badge"}</button></form><Records records={data.visitors} columns={[[uiLanguage === "ar" ? "رقم الزائر" : "Visitor ID",x=>x.visitorNumber],[uiLanguage === "ar" ? "الاسم" : "Name",x=>x.fullName],[uiLanguage === "ar" ? "الهاتف / واتساب" : "Phone / WhatsApp",x=><PhoneLinks phone={x.phone} language={uiLanguage}/>],[uiLanguage === "ar" ? "الغرض" : "Purpose",x=>x.purpose],[uiLanguage === "ar" ? "تسجيل الدخول" : "Check-in",x=>new Date(x.checkedInAt).toLocaleString(uiLanguage)],[uiLanguage === "ar" ? "الحالة" : "Status",x=>enumLabel(x.status, uiLanguage)],[uiLanguage === "ar" ? "إجراء" : "Action",x=>x.status==="inside"?<button type="button" onClick={()=>checkoutVisitor(x._id)}>{uiLanguage === "ar" ? "تسجيل المغادرة" : "Check out"}</button>:"—"]]}/></>}
      {panel === "nursing" && <SchoolNursingTab user={user} />}
      {panel === "registers" && <SchoolRegisters user={user} />}
      {panel === "sap" && <SapIntegrationPanel transactions={data.transactions} onRefresh={refresh} />}
      {panel === "announcements" && <Announcements currentUser={user} />}
      {panel === "posts" && <SchoolPosts currentUser={user} />}
      {panel === "tests" && <SchoolTests currentUser={user} />}
      {panel === "calendar" && <AcademicCalendar currentUser={user} />}
      {panel === "behavior" && <BehaviorTracker currentUser={user} />}
      {panel === "documents" && <DocumentManager currentUser={user} />}
      {panel === "audit-log" && <AuditLog currentUser={user} />}
      {panel === "facilities" && <SchoolFacilities currentUser={user} />}
      {panel === "chat" && <ChatRoom currentUser={user} />}
      {panel === "payments" && <div style={{ padding: 20, color: "#6a7e8c" }}>{uiLanguage === "ar" ? "انتقل إلى قسم الدفع من القائمة الرئيسية." : "Go to the payment portal from the main menu."}</div>}
    </>}
    </div>
  </section>;
}





