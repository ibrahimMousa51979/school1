import { useCallback, useEffect, useState } from "react";
import { BookOpenCheck, FileHeart, GraduationCap, Printer, Search, Users } from "lucide-react";
import api from "../api/axiosClient.js";
import { todayLocal } from "../utils/dates.js";
import { EmailLink, PhoneLinks } from "./ContactLinks.jsx";

const card = { background: "#fff", border: "1px solid #dbe4e8", borderRadius: 12, padding: 18 };
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12, alignItems: "end" };
const schoolName = (lang) => (lang === "ar" ? "مدرسة الروضة المحمدية الدولية" : "Al Rawda Al Muhammadiyah International School");
const personName = (leave) => leave.personType === "student"
  ? `${leave.student?.firstName || ""} ${leave.student?.middleName || ""} ${leave.student?.lastName || ""}`.replace(/\s+/g, " ").trim()
  : (leave.staff?.name || "");
const classLabel = (leave, lang) => leave.personType === "student"
  ? [leave.stage?.name || leave.student?.stage?.name, leave.classroom?.name || leave.student?.classroom?.name,
     leave.classroom?.section || leave.student?.classroom?.section].filter(Boolean).join(" · ")
  : [leave.staff?.jobTitle, leave.staff?.department, leave.staff?.role].filter(Boolean).join(" · ") || (lang === "ar" ? "موظف" : "Staff member");
const fmtDate = (value, locale) => {
  if (!value) return "—";
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString(locale);
};
const dayCount = (leave) => Math.max(1, Math.round((Date.parse(leave.toDate) - Date.parse(leave.fromDate)) / 86400000) + 1);

// Print only one marked area (certificate or register) via print CSS.
export function printArea(areaClass) {
  document.body.classList.add("printing-area", areaClass);
  const cleanup = () => document.body.classList.remove("printing-area", areaClass);
  window.addEventListener("afterprint", cleanup, { once: true });
  setTimeout(() => { window.print(); setTimeout(cleanup, 500); }, 50);
}

// Printable sick leave certificate (شهادة إجازة مرضية).
export function SickLeaveCertificate({ leave, lang }) {
  const t = (a, e) => (lang === "ar" ? a : e);
  const locale = lang === "ar" ? "ar-AE" : "en-US";
  if (!leave) return null;
  return (
    <article className="sick-leave-certificate certificate-print-area" dir={lang === "ar" ? "rtl" : "ltr"}>
      <header className="certificate-header">
        <div>
          <h2>{schoolName(lang)}</h2>
          <p>{t("العيادة المدرسية", "School Clinic")}</p>
        </div>
        <div className="certificate-meta">
          <p>{t("رقم الشهادة", "Certificate no.")}: <strong>{leave.certificateNumber}</strong></p>
          <p>{t("تاريخ الإصدار", "Issued")}: {fmtDate(leave.createdAt, locale)}</p>
          {leave.status === "cancelled" && <p className="certificate-cancelled">{t("ملغاة", "Cancelled")}</p>}
        </div>
      </header>
      <h3 className="certificate-title">{t("شهادة إجازة مرضية", "Sick Leave Certificate")}</h3>
      <p className="certificate-body">
        {t("تشهد العيادة المدرسية بأن", "The school clinic certifies that")}{" "}
        <strong>{personName(leave)}</strong>
        {leave.personType === "student"
          ? <> ({t("الطالب/ة", "student")}{leave.student?.admissionNumber ? ` · ${leave.student.admissionNumber}` : ""} · {classLabel(leave, lang)})</>
          : <> ({classLabel(leave, lang)}{leave.staff?.employeeId ? ` · ${leave.staff.employeeId}` : ""})</>}{" "}
        {t("يحتاج إلى إجازة مرضية وراحة في المنزل", "requires sick leave and rest at home")}{" "}
        {t("من", "from")} <strong>{fmtDate(leave.fromDate, locale)}</strong>{" "}
        {t("إلى", "to")} <strong>{fmtDate(leave.toDate, locale)}</strong>
        {" "}({dayCount(leave)} {t("يوم", "day(s)")})
        {t("، على أن يعود بعد انتهاء الإجازة ما لم تستدعِ حالته مراجعة طبية أخرى.",
           ", and should return after the leave ends unless further medical review is needed.")}
      </p>
      <dl className="certificate-details">
        <div><dt>{t("السبب", "Reason")}</dt><dd>{leave.reason}</dd></div>
        {leave.diagnosis && <div><dt>{t("التشخيص", "Diagnosis")}</dt><dd>{leave.diagnosis}</dd></div>}
        {leave.notes && <div><dt>{t("ملاحظات", "Notes")}</dt><dd>{leave.notes}</dd></div>}
      </dl>
      <footer className="certificate-signatures">
        <div>
          <p>{t("الممرض/ة / الطبيب", "Nurse / Doctor")}: {leave.issuedBy?.name || ""}</p>
          <p className="signature-line">{t("التوقيع", "Signature")}</p>
        </div>
        <div className="stamp-box">{t("ختم المدرسة", "School stamp")}</div>
      </footer>
    </article>
  );
}

const statusLabels = {
  Present: ["حاضر", "Present"], Absent: ["غائب", "Absent"], Late: ["متأخر", "Late"],
  Excused: ["بعذر", "Excused"], NotRecorded: ["غير مسجل", "Not recorded"],
};

export default function SchoolRegisters({ user }) {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const t = (a, e) => (lang === "ar" ? a : e);
  const locale = lang === "ar" ? "ar-AE" : "en-US";
  const role = String(user?.role || "").toLowerCase();
  const canIssue = ["admin", "school_admin", "vice_principal", "nurse"].includes(role);
  // Whole-school register is private to school administration / admin.
  const isLeadership = ["admin", "school_admin", "vice_principal"].includes(role);
  const canGrades = [...["admin", "school_admin", "vice_principal"], "teacher", "supervisor", "floor_supervisor"].includes(role);
  const roleLabels = {
    admin: ["مدير النظام", "System admin"], school_admin: ["مدير المدرسة/ مديرة المدرسة", "School Principal"],
    vice_principal: ["وكيل المدرسة", "Vice principal"], manager: ["مدير", "Manager"],
    supervisor: ["مشرف", "Supervisor"], floor_supervisor: ["مشرف طابق", "Floor supervisor"],
    transport_manager: ["مدير النقل", "Transport manager"], accounting_manager: ["مدير المحاسبة", "Accounting manager"],
    hr: ["الموارد البشرية", "HR"], teacher: ["معلم", "Teacher"], student: ["طالب", "Student"],
  };
  const roleLabel = (r) => (roleLabels[r] ? t(roleLabels[r][0], roleLabels[r][1]) : r);
  const typeLabel = (type) => (type === "student" ? t("طالب", "Student")
    : type === "teacher" ? t("معلم", "Teacher") : t("مدير / إدارة", "Manager / leadership"));
  const subjectName = (s) => (lang === "ar" ? (s?.nameAr || s?.name || "") : (s?.nameEn || s?.name || ""));
  const classText = (c) => (c ? `${c.stage?.name ? `${c.stage.name} · ` : ""}${c.name || ""} ${c.section || ""}`.trim() : "—");
  const [tab, setTab] = useState("attendance");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Attendance register state
  const [regFilter, setRegFilter] = useState({ date: todayLocal(), stage: "", classroom: "" });
  const [register, setRegister] = useState(null);
  const [regLoading, setRegLoading] = useState(false);

  // Sick leave state
  const [leaveFilter, setLeaveFilter] = useState({ q: "", personType: "", stage: "", classroom: "", from: "", to: "" });
  const [leaveData, setLeaveData] = useState({ leaves: [], students: [], staff: [], stages: [], classes: [] });
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const emptyLeaveForm = () => ({ personType: "student", student: "", staff: "", clinicVisit: "",
    fromDate: todayLocal(), toDate: todayLocal(), reason: "", diagnosis: "", notes: "" });
  const [leaveForm, setLeaveForm] = useState(emptyLeaveForm);

  // Whole-school register + grades register state
  const emptyMeta = { stages: [], classes: [], subjects: [], years: [], departments: [] };
  const [generalFilter, setGeneralFilter] = useState({ q: "", type: "", academicYear: "", stage: "", classroom: "", department: "", subject: "" });
  const [generalData, setGeneralData] = useState({ rows: [], totals: null, ...emptyMeta });
  const [generalLoading, setGeneralLoading] = useState(false);
  const [gradesFilter, setGradesFilter] = useState({ q: "", academicYear: "", stage: "", classroom: "", subject: "", term: "" });
  const [gradesData, setGradesData] = useState({ rows: [], totals: null, terms: [], ...emptyMeta });
  const [gradesLoading, setGradesLoading] = useState(false);

  const loadRegister = useCallback(async (filters) => {
    setRegLoading(true);
    try {
      const params = {};
      for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
      const { data } = await api.get("/school/registers/attendance", { params });
      setRegister(data); setError("");
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تحميل سجل الحضور.", "Unable to load the attendance register."));
    } finally { setRegLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadLeaves = useCallback(async (filters) => {
    setLeaveLoading(true);
    try {
      const params = {};
      for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
      const { data } = await api.get("/school/sick-leaves", { params });
      setLeaveData(data); setError("");
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تحميل سجل الإجازات المرضية.", "Unable to load the sick leave register."));
    } finally { setLeaveLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadGeneral = useCallback(async (filters) => {
    setGeneralLoading(true);
    try {
      const params = {};
      for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
      const { data } = await api.get("/school/registers/general", { params });
      setGeneralData(data); setError("");
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تحميل سجل المدرسة العام.", "Unable to load the whole-school register."));
    } finally { setGeneralLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadGrades = useCallback(async (filters) => {
    setGradesLoading(true);
    try {
      const params = {};
      for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
      const { data } = await api.get("/school/registers/grades", { params });
      setGradesData(data); setError("");
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تحميل سجل الدرجات.", "Unable to load the grades register."));
    } finally { setGradesLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { void loadRegister(regFilter); }, [regFilter, loadRegister]);
  useEffect(() => {
    if (tab !== "general" || !isLeadership) return undefined;
    const timer = setTimeout(() => { void loadGeneral(generalFilter); }, 350);
    return () => clearTimeout(timer);
  }, [tab, isLeadership, generalFilter, loadGeneral]);
  useEffect(() => {
    if (tab !== "grades" || !canGrades) return undefined;
    const timer = setTimeout(() => { void loadGrades(gradesFilter); }, 350);
    return () => clearTimeout(timer);
  }, [tab, canGrades, gradesFilter, loadGrades]);
  useEffect(() => {
    const timer = setTimeout(() => { void loadLeaves(leaveFilter); }, 350);
    return () => clearTimeout(timer);
  }, [leaveFilter, loadLeaves]);

  // Prefill from a clinic visit ("إجازة مرضية" button in the nursing tab).
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("sickLeavePrefill");
      if (raw) {
        sessionStorage.removeItem("sickLeavePrefill");
        const prefill = JSON.parse(raw);
        setLeaveForm((old) => ({ ...old, personType: "student", student: prefill.student || "",
          clinicVisit: prefill.clinicVisit || "", reason: prefill.reason || "" }));
        setTab("sick-leave");
      }
    } catch { /* ignore */ }
  }, []);

  async function issueLeave(e) {
    e.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/school/sick-leaves", leaveForm);
      setSelectedLeave(data.leave);
      setLeaveForm(emptyLeaveForm());
      setNotice(t("تم إصدار شهادة الإجازة المرضية. راجعها ثم اطبعها.", "Sick leave certificate issued. Review it, then print."));
      await loadLeaves(leaveFilter);
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر إصدار الإجازة المرضية.", "Unable to issue the sick leave."));
    } finally { setSaving(false); }
  }

  async function cancelLeave(leave) {
    if (!window.confirm(t(`إلغاء الإجازة ${leave.certificateNumber}؟`, `Cancel sick leave ${leave.certificateNumber}?`))) return;
    try {
      await api.patch(`/school/sick-leaves/${leave._id}/cancel`);
      setNotice(t("تم إلغاء الإجازة.", "Sick leave cancelled."));
      if (selectedLeave?._id === leave._id) setSelectedLeave(null);
      await loadLeaves(leaveFilter);
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر إلغاء الإجازة.", "Unable to cancel the sick leave."));
    }
  }

  const stages = register?.stages?.length ? register.stages : leaveData.stages;
  const classes = register?.classes?.length ? register.classes : leaveData.classes;
  const classOptions = classes.filter((c) => !regFilter.stage || String(c.stage?._id || c.stage) === String(regFilter.stage));
  const leaveClassOptions = classes.filter((c) => !leaveFilter.stage || String(c.stage?._id || c.stage) === String(leaveFilter.stage));
  const tabBtn = (id, label) => (
    <button type="button" onClick={() => setTab(id)} aria-pressed={tab === id}
      style={{ padding: "8px 14px", borderRadius: 8, cursor: "pointer", border: "1px solid #cbd5e1",
        background: tab === id ? "#176b49" : "#fff", color: tab === id ? "#fff" : "#17364b" }}>{label}</button>
  );

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <header style={card}>
        <h2><BookOpenCheck /> {t("سجلات المدرسة", "School registers")}</h2>
        <p>{t("سجل الحضور والغياب لكل فصل وكل مرحلة، وسجل الإجازات المرضية للطلاب والموظفين مع استخراج شهادة قابلة للطباعة.",
              "Attendance register for every class and stage, and the sick leave register for students and staff with printable certificates.")}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {tabBtn("attendance", t("سجل الحضور والغياب", "Attendance register"))}
          {tabBtn("sick-leave", t("سجل الإجازات المرضية", "Sick leave register"))}
          {isLeadership && tabBtn("general", t("سجل المدرسة العام", "Whole-school register"))}
          {canGrades && tabBtn("grades", t("سجل الدرجات", "Grades register"))}
        </div>
      </header>

      {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
      {notice && <p role="status" style={{ color: "#15803d" }}>{notice}</p>}

      {tab === "attendance" && (
        <>
          <section style={card}>
            <div style={grid}>
              <label>{t("التاريخ", "Date")}
                <input type="date" value={regFilter.date} onChange={(e) => setRegFilter({ ...regFilter, date: e.target.value })} />
              </label>
              <label>{t("المرحلة", "Stage")}
                <select value={regFilter.stage} onChange={(e) => setRegFilter({ ...regFilter, stage: e.target.value, classroom: "" })}>
                  <option value="">{t("كل المراحل", "All stages")}</option>
                  {stages.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </label>
              <label>{t("الفصل", "Class")}
                <select value={regFilter.classroom} onChange={(e) => setRegFilter({ ...regFilter, classroom: e.target.value })}>
                  <option value="">{t("كل فصول المرحلة", "All classes in stage")}</option>
                  {classOptions.map((c) => <option key={c._id} value={c._id}>{c.stage?.name || ""} · {c.name} {c.section}</option>)}
                </select>
              </label>
              <button type="button" className="btn" onClick={() => printArea("print-register")}>
                <Printer size={16} /> {t("طباعة السجل", "Print register")}
              </button>
            </div>
          </section>

          <section style={card} className="register-print-area">
            <h3>{schoolName(lang)} — {t("سجل الحضور والغياب", "Attendance register")} · {fmtDate(register?.date || regFilter.date, locale)}</h3>
            {register?.totals && (
              <p>{t("الإجمالي", "Total")}: {register.totals.total} · {t("حاضر", "Present")}: {register.totals.present} · {t("غائب", "Absent")}: {register.totals.absent} · {t("متأخر", "Late")}: {register.totals.late} · {t("بعذر", "Excused")}: {register.totals.excused} · {t("إجازة مرضية", "Sick leave")}: {register.totals.sickLeave} · {t("غير مسجل", "Not recorded")}: {register.totals.notRecorded}</p>
            )}
            {regLoading ? <p>{t("جارٍ التحميل…", "Loading…")}</p>
              : !register?.groups?.length ? <p>{t("لا توجد فصول مطابقة.", "No matching classes.")}</p>
              : register.groups.map((group) => (
                <div key={group.classroom._id} style={{ marginBottom: 24 }}>
                  <h4>{group.classroom.stage?.name || ""} · {group.classroom.name} {group.classroom.section}
                    {` — ${t("حاضر", "Present")} ${group.summary.present}/${group.summary.total} · ${t("غائب", "Absent")} ${group.summary.absent} · ${t("إجازة مرضية", "Sick leave")} ${group.summary.sickLeave}`}</h4>
                  {!group.rows.length ? <p>{t("لا يوجد طلاب في هذا الفصل.", "No students in this class.")}</p> : (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%" }}>
                        <thead><tr>
                          <th>#</th><th>{t("رقم القبول", "Admission no.")}</th><th>{t("الطالب", "Student")}</th>
                          <th>{t("الحالة", "Status")}</th><th>{t("الدخول", "In")}</th><th>{t("الخروج", "Out")}</th>
                          <th>{t("إجازة مرضية", "Sick leave")}</th><th>{t("ملاحظة", "Note")}</th>
                        </tr></thead>
                        <tbody>
                          {group.rows.map((row, i) => (
                            <tr key={row.student._id}>
                              <td>{i + 1}</td>
                              <td>{row.student.admissionNumber}</td>
                              <td>{`${row.student.firstName} ${row.student.middleName || ""} ${row.student.lastName}`.replace(/\s+/g, " ").trim()}</td>
                              <td>{statusLabels[row.status] ? t(statusLabels[row.status][0], statusLabels[row.status][1]) : row.status}</td>
                              <td>{row.checkIn ? new Date(row.checkIn).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                              <td>{row.checkOut ? new Date(row.checkOut).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                              <td>{row.sickLeave ? `✅ ${row.sickLeave.certificateNumber}` : "—"}</td>
                              <td>{row.note || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            <p style={{ marginTop: 16 }}>{t("توقيع المعلم/ة", "Teacher signature")}: ____________________ &nbsp;&nbsp; {t("توقيع المشرف/ة", "Supervisor signature")}: ____________________</p>
          </section>
        </>
      )}

      {tab === "sick-leave" && (
        <>
          {canIssue && (
            <form onSubmit={issueLeave} style={{ ...card, ...grid }}>
              <h3 style={{ gridColumn: "1 / -1", margin: 0 }}><FileHeart size={18} /> {t("استخراج إجازة مرضية", "Issue sick leave certificate")}</h3>
              <label>{t("النوع", "Type")}
                <select value={leaveForm.personType} onChange={(e) => setLeaveForm({ ...leaveForm, personType: e.target.value, student: "", staff: "" })}>
                  <option value="student">{t("طالب", "Student")}</option>
                  <option value="staff">{t("موظف", "Staff member")}</option>
                </select>
              </label>
              {leaveForm.personType === "student" ? (
                <label>{t("الطالب", "Student")}
                  <select value={leaveForm.student} required onChange={(e) => setLeaveForm({ ...leaveForm, student: e.target.value })}>
                    <option value="">{t("اختر الطالب", "Select a student")}</option>
                    {leaveData.students.map((s) => (
                      <option key={s._id} value={s._id}>{s.admissionNumber} · {s.firstName} {s.lastName} · {s.stage?.name || ""} {s.classroom?.name || ""} {s.classroom?.section || ""}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label>{t("الموظف", "Staff member")}
                  <select value={leaveForm.staff} required onChange={(e) => setLeaveForm({ ...leaveForm, staff: e.target.value })}>
                    <option value="">{t("اختر الموظف", "Select a staff member")}</option>
                    {leaveData.staff.map((s) => (
                      <option key={s._id} value={s._id}>{s.employeeId} · {s.name} · {s.jobTitle || s.role}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>{t("من تاريخ", "From date")}
                <input type="date" value={leaveForm.fromDate} required onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value, toDate: leaveForm.toDate < e.target.value ? e.target.value : leaveForm.toDate })} />
              </label>
              <label>{t("إلى تاريخ", "To date")}
                <input type="date" value={leaveForm.toDate} required min={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} />
              </label>
              <label>{t("السبب", "Reason")}
                <input value={leaveForm.reason} required minLength={2} maxLength={250} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  placeholder={t("مثال: ارتفاع درجة الحرارة", "e.g. Fever")} />
              </label>
              <label>{t("التشخيص (اختياري)", "Diagnosis (optional)")}
                <input value={leaveForm.diagnosis} maxLength={250} onChange={(e) => setLeaveForm({ ...leaveForm, diagnosis: e.target.value })} />
              </label>
              <label>{t("ملاحظات (اختياري)", "Notes (optional)")}
                <input value={leaveForm.notes} maxLength={500} onChange={(e) => setLeaveForm({ ...leaveForm, notes: e.target.value })} />
              </label>
              <button className="btn" disabled={saving}>{saving ? t("جارٍ الإصدار…", "Issuing…") : t("إصدار الشهادة", "Issue certificate")}</button>
            </form>
          )}

          {selectedLeave && (
            <section style={card}>
              <SickLeaveCertificate leave={selectedLeave} lang={lang} />
              <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                <button type="button" className="btn" onClick={() => printArea("print-certificate")}>
                  <Printer size={16} /> {t("طباعة الشهادة", "Print certificate")}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedLeave(null)}>{t("إغلاق", "Close")}</button>
              </div>
            </section>
          )}

          <section style={card}>
            <h3><Search size={18} /> {t("بحث في سجل الإجازات المرضية", "Search the sick leave register")}</h3>
            <div style={grid}>
              <label>{t("الاسم أو الرقم", "Name or ID")}
                <input type="search" value={leaveFilter.q} onChange={(e) => setLeaveFilter({ ...leaveFilter, q: e.target.value })}
                  placeholder={t("ابحث بالاسم أو رقم الشهادة...", "Search by name or certificate no...")} />
              </label>
              <label>{t("النوع", "Type")}
                <select value={leaveFilter.personType} onChange={(e) => setLeaveFilter({ ...leaveFilter, personType: e.target.value })}>
                  <option value="">{t("الكل", "All")}</option>
                  <option value="student">{t("طلاب", "Students")}</option>
                  {canIssue && <option value="staff">{t("موظفون", "Staff")}</option>}
                </select>
              </label>
              <label>{t("المرحلة", "Stage")}
                <select value={leaveFilter.stage} onChange={(e) => setLeaveFilter({ ...leaveFilter, stage: e.target.value, classroom: "" })}>
                  <option value="">{t("كل المراحل", "All stages")}</option>
                  {stages.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </label>
              <label>{t("الفصل", "Class")}
                <select value={leaveFilter.classroom} onChange={(e) => setLeaveFilter({ ...leaveFilter, classroom: e.target.value })}>
                  <option value="">{t("كل الفصول", "All classes")}</option>
                  {leaveClassOptions.map((c) => <option key={c._id} value={c._id}>{c.stage?.name || ""} · {c.name} {c.section}</option>)}
                </select>
              </label>
              <label>{t("من تاريخ", "From date")}
                <input type="date" value={leaveFilter.from} onChange={(e) => setLeaveFilter({ ...leaveFilter, from: e.target.value })} />
              </label>
              <label>{t("إلى تاريخ", "To date")}
                <input type="date" value={leaveFilter.to} onChange={(e) => setLeaveFilter({ ...leaveFilter, to: e.target.value })} />
              </label>
              <button type="button" className="btn" onClick={() => printArea("print-register")}>
                <Printer size={16} /> {t("طباعة السجل", "Print register")}
              </button>
            </div>
          </section>

          <section style={card} className="register-print-area">
            <h3>{schoolName(lang)} — {t("سجل الإجازات المرضية", "Sick leave register")} ({leaveData.leaves.length})</h3>
            {leaveLoading ? <p>{t("جارٍ التحميل…", "Loading…")}</p>
              : !leaveData.leaves.length ? <p>{t("لا توجد إجازات مرضية مطابقة.", "No matching sick leaves.")}</p>
              : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%" }}>
                    <thead><tr>
                      <th>{t("رقم الشهادة", "Certificate")}</th><th>{t("النوع", "Type")}</th><th>{t("الاسم", "Name")}</th>
                      <th>{t("المرحلة / الفصل / الوظيفة", "Stage / class / job")}</th><th>{t("من", "From")}</th><th>{t("إلى", "To")}</th>
                      <th>{t("أيام", "Days")}</th><th>{t("السبب", "Reason")}</th><th>{t("أصدرها", "Issued by")}</th>
                      <th>{t("الحالة", "Status")}</th><th className="no-print">{t("إجراءات", "Actions")}</th>
                    </tr></thead>
                    <tbody>
                      {leaveData.leaves.map((leave) => (
                        <tr key={leave._id} style={leave.status === "cancelled" ? { opacity: 0.55 } : undefined}>
                          <td>{leave.certificateNumber}</td>
                          <td>{leave.personType === "student" ? t("طالب", "Student") : t("موظف", "Staff")}</td>
                          <td>{personName(leave)}</td>
                          <td>{classLabel(leave, lang)}</td>
                          <td>{fmtDate(leave.fromDate, locale)}</td>
                          <td>{fmtDate(leave.toDate, locale)}</td>
                          <td>{dayCount(leave)}</td>
                          <td>{leave.reason}</td>
                          <td>{leave.issuedBy?.name || "—"}</td>
                          <td>{leave.status === "cancelled" ? t("ملغاة", "Cancelled") : t("سارية", "Active")}</td>
                          <td className="no-print">
                            <button type="button" className="btn btn-secondary" onClick={() => setSelectedLeave(leave)}>
                              {t("الشهادة", "Certificate")}
                            </button>
                            {canIssue && leave.status === "active" && (
                              <button type="button" className="btn btn-secondary" onClick={() => cancelLeave(leave)}>
                                {t("إلغاء", "Cancel")}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
          </section>
        </>
      )}
      {tab === "general" && isLeadership && (
        <>
          <section style={card}>
            <h3><Users size={18} /> {t("بحث في سجل المدرسة العام", "Search the whole-school register")}</h3>
            <p>{t("سجل خاص بإدارة المدرسة والأدمن فقط: جميع الطلاب المقيدين والمعلمين والمديرين.",
                  "Private to school administration and admin only: all enrolled students, teachers and managers.")}</p>
            <div style={grid}>
              <label>{t("الاسم أو الرقم", "Name or ID")}
                <input type="search" value={generalFilter.q} onChange={(e) => setGeneralFilter({ ...generalFilter, q: e.target.value })}
                  placeholder={t("ابحث بالاسم أو الرقم...", "Search by name or ID...")} />
              </label>
              <label>{t("النوع", "Type")}
                <select value={generalFilter.type} onChange={(e) => setGeneralFilter({ ...generalFilter, type: e.target.value })}>
                  <option value="">{t("الكل", "All")}</option>
                  <option value="student">{t("طلاب", "Students")}</option>
                  <option value="teacher">{t("معلمون", "Teachers")}</option>
                  <option value="manager">{t("مديرون / إدارة", "Managers / leadership")}</option>
                </select>
              </label>
              <label>{t("السنة الدراسية", "Academic year")}
                <select value={generalFilter.academicYear} onChange={(e) => setGeneralFilter({ ...generalFilter, academicYear: e.target.value })}>
                  <option value="">{t("كل السنوات", "All years")}</option>
                  {(generalData.years || []).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
              <label>{t("المرحلة", "Stage")}
                <select value={generalFilter.stage} onChange={(e) => setGeneralFilter({ ...generalFilter, stage: e.target.value, classroom: "" })}>
                  <option value="">{t("كل المراحل", "All stages")}</option>
                  {(generalData.stages || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </label>
              <label>{t("الفصل", "Class")}
                <select value={generalFilter.classroom} onChange={(e) => setGeneralFilter({ ...generalFilter, classroom: e.target.value })}>
                  <option value="">{t("كل الفصول", "All classes")}</option>
                  {(generalData.classes || []).filter((c) => !generalFilter.stage || String(c.stage?._id || c.stage) === String(generalFilter.stage))
                    .map((c) => <option key={c._id} value={c._id}>{classText(c)}</option>)}
                </select>
              </label>
              <label>{t("القسم", "Department")}
                <select value={generalFilter.department} onChange={(e) => setGeneralFilter({ ...generalFilter, department: e.target.value })}>
                  <option value="">{t("كل الأقسام", "All departments")}</option>
                  {(generalData.departments || []).map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>{t("المادة", "Subject")}
                <select value={generalFilter.subject} onChange={(e) => setGeneralFilter({ ...generalFilter, subject: e.target.value })}>
                  <option value="">{t("كل المواد", "All subjects")}</option>
                  {(generalData.subjects || []).map((s) => <option key={s._id} value={s._id}>{subjectName(s)}</option>)}
                </select>
              </label>
              <button type="button" className="btn" onClick={() => printArea("print-register")}>
                <Printer size={16} /> {t("طباعة السجل", "Print register")}
              </button>
            </div>
          </section>

          <section style={card} className="register-print-area">
            <h3>{schoolName(lang)} — {t("سجل المدرسة العام", "Whole-school register")}
              {generalFilter.academicYear ? ` · ${generalFilter.academicYear}` : ""}</h3>
            {generalData.totals && (
              <p>{t("الإجمالي", "Total")}: {generalData.totals.total} · {t("طلاب", "Students")}: {generalData.totals.students}
                {" · "}{t("معلمون", "Teachers")}: {generalData.totals.teachers}
                {" · "}{t("مديرون", "Managers")}: {generalData.totals.managers}</p>
            )}
            {generalLoading ? <p>{t("جارٍ التحميل…", "Loading…")}</p>
              : !generalData.rows.length ? <p>{t("لا توجد نتائج مطابقة.", "No matching records.")}</p>
              : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%" }}>
                    <thead><tr>
                      <th>#</th><th>{t("النوع", "Type")}</th><th>{t("الرقم", "ID")}</th><th>{t("الاسم", "Name")}</th>
                      <th>{t("الوظيفة / الدور", "Job / role")}</th><th>{t("القسم", "Department")}</th>
                      <th>{t("المرحلة", "Stage")}</th><th>{t("الفصل", "Class")}</th>
                      <th>{t("السنة الدراسية", "Academic year")}</th><th>{t("المواد", "Subjects")}</th>
                      <th>{t("الهاتف", "Phone")}</th><th>{t("البريد الإلكتروني", "Email")}</th>
                      <th>{t("تاريخ القيد / التعيين", "Enrolled / hired")}</th>
                    </tr></thead>
                    <tbody>
                      {generalData.rows.map((row, i) => (
                        <tr key={`${row.type}-${row.id}`}>
                          <td>{i + 1}</td>
                          <td>{typeLabel(row.type)}</td>
                          <td>{row.code || "—"}</td>
                          <td>{row.name}</td>
                          <td>{row.jobTitle || roleLabel(row.role)}</td>
                          <td>{row.department || "—"}</td>
                          <td>{row.stage?.name || row.classrooms?.[0]?.stage?.name || "—"}</td>
                          <td>{row.classrooms?.length ? row.classrooms.map(classText).join("، ") : classText(row.classroom)}</td>
                          <td>{row.academicYear || "—"}</td>
                          <td>{row.subjects?.length ? row.subjects.map(subjectName).join("، ") : "—"}</td>
                          <td><PhoneLinks phone={row.phone} language={lang} /></td>
                          <td><EmailLink email={row.email} language={lang} /></td>
                          <td>{fmtDate(row.date, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            <p style={{ marginTop: 16 }}>{t("توقيع إدارة المدرسة", "School administration signature")}: ____________________</p>
          </section>
        </>
      )}

      {tab === "grades" && canGrades && (
        <>
          <section style={card}>
            <h3><GraduationCap size={18} /> {t("بحث في سجل درجات الطلاب", "Search the student grades register")}</h3>
            <div style={grid}>
              <label>{t("اسم الطالب أو رقمه", "Student name or ID")}
                <input type="search" value={gradesFilter.q} onChange={(e) => setGradesFilter({ ...gradesFilter, q: e.target.value })}
                  placeholder={t("ابحث باسم الطالب...", "Search by student name...")} />
              </label>
              <label>{t("السنة الدراسية", "Academic year")}
                <select value={gradesFilter.academicYear} onChange={(e) => setGradesFilter({ ...gradesFilter, academicYear: e.target.value })}>
                  <option value="">{t("كل السنوات", "All years")}</option>
                  {(gradesData.years || []).map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
              <label>{t("المرحلة", "Stage")}
                <select value={gradesFilter.stage} onChange={(e) => setGradesFilter({ ...gradesFilter, stage: e.target.value, classroom: "" })}>
                  <option value="">{t("كل المراحل", "All stages")}</option>
                  {(gradesData.stages || []).map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </label>
              <label>{t("الفصل", "Class")}
                <select value={gradesFilter.classroom} onChange={(e) => setGradesFilter({ ...gradesFilter, classroom: e.target.value })}>
                  <option value="">{t("كل الفصول", "All classes")}</option>
                  {(gradesData.classes || []).filter((c) => !gradesFilter.stage || String(c.stage?._id || c.stage) === String(gradesFilter.stage))
                    .map((c) => <option key={c._id} value={c._id}>{classText(c)}</option>)}
                </select>
              </label>
              <label>{t("المادة", "Subject")}
                <select value={gradesFilter.subject} onChange={(e) => setGradesFilter({ ...gradesFilter, subject: e.target.value })}>
                  <option value="">{t("كل المواد", "All subjects")}</option>
                  {(gradesData.subjects || []).map((s) => <option key={s._id} value={s._id}>{subjectName(s)}</option>)}
                </select>
              </label>
              <label>{t("الفصل الدراسي / الفترة", "Term / period")}
                <select value={gradesFilter.term} onChange={(e) => setGradesFilter({ ...gradesFilter, term: e.target.value })}>
                  <option value="">{t("كل الفترات", "All terms")}</option>
                  {(gradesData.terms || []).map((term) => <option key={term} value={term}>{term}</option>)}
                </select>
              </label>
              <button type="button" className="btn" onClick={() => printArea("print-register")}>
                <Printer size={16} /> {t("طباعة السجل", "Print register")}
              </button>
            </div>
          </section>

          <section style={card} className="register-print-area">
            <h3>{schoolName(lang)} — {t("سجل درجات الطلاب", "Student grades register")}
              {gradesFilter.academicYear ? ` · ${gradesFilter.academicYear}` : ""}</h3>
            {gradesData.totals && (
              <p>{t("عدد الدرجات", "Grades")}: {gradesData.totals.total} · {t("طلاب", "Students")}: {gradesData.totals.students}
                {" · "}{t("المتوسط", "Average")}: {gradesData.totals.average == null ? "—" : `${gradesData.totals.average}%`}
                {" · "}{t("ناجح", "Passed")}: {gradesData.totals.passed} · {t("راسب", "Failed")}: {gradesData.totals.failed}</p>
            )}
            {gradesLoading ? <p>{t("جارٍ التحميل…", "Loading…")}</p>
              : !gradesData.rows.length ? <p>{t("لا توجد درجات مطابقة.", "No matching grades.")}</p>
              : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%" }}>
                    <thead><tr>
                      <th>#</th><th>{t("رقم القبول", "Admission no.")}</th><th>{t("الطالب", "Student")}</th>
                      <th>{t("المرحلة", "Stage")}</th><th>{t("الفصل", "Class")}</th><th>{t("المادة", "Subject")}</th>
                      <th>{t("الامتحان", "Exam")}</th><th>{t("الفترة", "Term")}</th><th>{t("التاريخ", "Date")}</th>
                      <th>{t("الدرجة", "Mark")}</th><th>{t("النسبة", "Percentage")}</th><th>{t("التقدير", "Grade")}</th>
                      <th>{t("ملاحظات", "Comments")}</th><th>{t("أدخلها", "Entered by")}</th>
                    </tr></thead>
                    <tbody>
                      {gradesData.rows.map((row, i) => (
                        <tr key={row.id}>
                          <td>{i + 1}</td>
                          <td>{row.student.admissionNumber}</td>
                          <td>{row.student.name}</td>
                          <td>{row.stage?.name || "—"}</td>
                          <td>{classText(row.classroom)}</td>
                          <td>{subjectName(row.subject) || "—"}</td>
                          <td>{row.exam.name}</td>
                          <td>{row.exam.periodLabel || row.exam.term}</td>
                          <td>{fmtDate(row.exam.examDate, locale)}</td>
                          <td>{row.marks} / {row.exam.maxMarks}</td>
                          <td>{row.percentage}%</td>
                          <td>{row.letterGrade}</td>
                          <td>{row.comments || "—"}</td>
                          <td>{row.enteredBy || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            <p style={{ marginTop: 16 }}>{t("توقيع المعلم/ة", "Teacher signature")}: ____________________
              &nbsp;&nbsp; {t("توقيع إدارة المدرسة", "School administration signature")}: ____________________</p>
          </section>
        </>
      )}
    </section>
  );
}
