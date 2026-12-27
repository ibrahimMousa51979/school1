import { useEffect, useState } from "react";
import api from "../api/axiosClient";
import SchoolBrandBanner from "./SchoolBrandBanner";
import ProfilePhoto from "./ProfilePhoto";
import PaymentTab from "./PaymentTab.jsx";
import SchoolTests from "./SchoolTests.jsx";
import Announcements from "./Announcements.jsx";
import SchoolPosts from "./SchoolPosts.jsx";
import { sectionTheme, sectionStyle } from "../utils/sectionTheme.js";
import { SickLeaveCertificate, printArea } from "./SchoolRegisters.jsx";

function SectionTitle({ id, children }) { const { Icon } = sectionTheme(id); return <h3 className="section-title" style={sectionStyle(id)}><span className="section-title-icon"><Icon size={20} /></span>{children}</h3>; }

export default function ParentPortalTab() {
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem("school_user") || "null") || { _id: null, role: "parent" }; } catch { return { _id: null, role: "parent" }; } })();
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const locale = lang === "ar" ? "ar-AE" : "en-US";
  const attendanceStatusLabel = (value) => ({
    present: lang === "ar" ? "حاضر" : "Present",
    absent: lang === "ar" ? "غائب" : "Absent",
    late: lang === "ar" ? "متأخر" : "Late",
    excused: lang === "ar" ? "غياب بعذر" : "Excused",
  }[value] || value);
  const invoiceStatusLabel = (value) => ({
    paid: lang === "ar" ? "مدفوعة" : "Paid",
    unpaid: lang === "ar" ? "غير مدفوعة" : "Unpaid",
    partial: lang === "ar" ? "مدفوعة جزئيًا" : "Partially paid",
    partially_paid: lang === "ar" ? "مدفوعة جزئيًا" : "Partially paid",
    pending: lang === "ar" ? "قيد الانتظار" : "Pending",
    overdue: lang === "ar" ? "متأخرة" : "Overdue",
    cancelled: lang === "ar" ? "ملغاة" : "Cancelled",
    draft: lang === "ar" ? "مسودة" : "Draft",
    issued: lang === "ar" ? "صادرة" : "Issued",
  }[value] || value);
  const formatDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value ?? "") : date.toLocaleDateString(locale);
  };
  const [data, setData] = useState({ students: [], records: [], marks: [], invoices: [], clinicVisits: [], sickLeaves: [] });
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePanel, setActivePanel] = useState("overview");
  useEffect(() => {
    const onOpenPanel = (event) => {
      const id = event.detail;
      setActivePanel(["tests", "payments", "announcements", "posts"].includes(id) ? id : "overview");
    };
    window.addEventListener("school:open-panel", onOpenPanel);
    return () => window.removeEventListener("school:open-panel", onOpenPanel);
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/school/parent/children"),
      api.get("/school/parent/attendance"),
      api.get("/school/parent/marks"),
      api.get("/school/parent/invoices"),
      api.get("/school/parent/clinic-visits").catch(() => ({ data: { visits: [] } })),
      api.get("/school/parent/sick-leaves").catch(() => ({ data: { leaves: [] } })),
    ]).then(([children, attendance, marks, invoices, clinic, sickLeaves]) => {
      if (active) setData({
        students: children.data.students || [],
        records: attendance.data.records || [],
        marks: marks.data.marks || [],
        invoices: invoices.data.invoices || [],
        clinicVisits: clinic.data.visits || [],
        sickLeaves: sickLeaves.data.leaves || [],
      });
    }).catch((err) => {
      if (active) setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل بوابة ولي الأمر." : "Unable to load the parent portal."));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <p className="state-msg loading-msg">{lang === "ar" ? "جارٍ تحميل معلومات ولي الأمر..." : "Loading parent information..."}</p>;
  if (error) return <p role="alert" className="text-red-600">{error}</p>;
  return <section className="space-y-6">
    <SchoolBrandBanner />
    <header><h2>{lang === "ar" ? "بوابة ولي الأمر" : "Parent Portal"}</h2><p>{lang === "ar" ? "الطلاب المرتبطون، والحضور، ودرجات الامتحانات، وفواتير الرسوم المدرسية، والدفع عبر الإنترنت." : "Linked students, attendance, exam marks, school fee invoices, and online payment."}</p></header>
    <nav style={{ display: "flex", gap: 8, marginBottom: 12 }}>
      <button type="button" onClick={() => setActivePanel("overview")} style={{ padding: "6px 12px", border: "1px solid #cbd5e1", borderRadius: 6, background: activePanel === "overview" ? "#176b49" : "#fff", color: activePanel === "overview" ? "#fff" : "#17364b", cursor: "pointer" }}>{lang === "ar" ? "نظرة عامة" : "Overview"}</button>
      <button type="button" onClick={() => setActivePanel("payments")} style={{ padding: "6px 12px", border: "1px solid #cbd5e1", borderRadius: 6, background: activePanel === "payments" ? "#176b49" : "#fff", color: activePanel === "payments" ? "#fff" : "#17364b", cursor: "pointer" }}>{lang === "ar" ? "الدفع عبر الإنترنت" : "Online Payment"}</button>
      <button type="button" onClick={() => setActivePanel("tests")} style={{ padding: "6px 12px", border: "1px solid #cbd5e1", borderRadius: 6, background: activePanel === "tests" ? "#176b49" : "#fff", color: activePanel === "tests" ? "#fff" : "#17364b", cursor: "pointer" }}>{lang === "ar" ? "الاختبارات" : "Tests"}</button>
      <button type="button" onClick={() => setActivePanel("announcements")} style={{ padding: "6px 12px", border: "1px solid #cbd5e1", borderRadius: 6, background: activePanel === "announcements" ? "#176b49" : "#fff", color: activePanel === "announcements" ? "#fff" : "#17364b", cursor: "pointer" }}>{lang === "ar" ? "الإعلانات" : "Announcements"}</button>
      <button type="button" onClick={() => setActivePanel("posts")} style={{ padding: "6px 12px", border: "1px solid #cbd5e1", borderRadius: 6, background: activePanel === "posts" ? "#176b49" : "#fff", color: activePanel === "posts" ? "#fff" : "#17364b", cursor: "pointer" }}>{lang === "ar" ? "منشورات المدرسة" : "School Posts"}</button>
    </nav>
    {activePanel === "payments" ? <PaymentTab currentUser={currentUser} /> : activePanel === "tests" ? <SchoolTests currentUser={currentUser} /> : activePanel === "announcements" ? <Announcements currentUser={currentUser} /> : activePanel === "posts" ? <SchoolPosts currentUser={currentUser} /> : (
      <>
    <section><SectionTitle id="students">{lang === "ar" ? "الطلاب المرتبطون بي" : "My students"}</SectionTitle>{data.students.length ? <ul>{data.students.map((student) => <li key={student._id} style={{display:"flex",alignItems:"center",gap:10,marginBlock:8}}><ProfilePhoto imagePath={"/school/profile-photos/students/"+student._id} name={student.firstName} size={64}/><span>{student.firstName} {student.lastName} · {student.admissionNumber} · {student.classroom?.name} {student.classroom?.section}
          <br /><small>{lang === "ar" ? "المصاريف" : "Fees"}: {student.feesStatus === "paid" ? (lang === "ar" ? "✅ مدفوعة بالكامل" : "✅ Paid in full") : student.feesStatus === "partial" ? (lang === "ar" ? `🟡 مدفوعة جزئيًا، المتبقي ${student.feesRemaining}` : `🟡 Partially paid, remaining ${student.feesRemaining}`) : student.feesStatus === "unpaid" ? (lang === "ar" ? `🔴 غير مدفوعة (${student.feesRemaining})` : `🔴 Unpaid (${student.feesRemaining})`) : (lang === "ar" ? "لا توجد فاتورة بعد" : "No invoice yet")}
          {" · "}{lang === "ar" ? "الزي المدرسي" : "Uniform"}: {student.uniform?.received ? (lang === "ar" ? `✅ استلمه${student.uniform.size ? ` (مقاس ${student.uniform.size})` : ""}` : `✅ Received${student.uniform.size ? ` (size ${student.uniform.size})` : ""}`) : (lang === "ar" ? "❌ لم يستلمه بعد" : "❌ Not received yet")}</small></span></li>)}</ul> : <p>{lang === "ar" ? "لا يوجد طلاب مرتبطون بحساب ولي الأمر هذا. تواصل مع مكتب استقبال المدرسة." : "No students are linked to this parent account. Contact school reception."}</p>}</section>
    <section><SectionTitle id="attendance">{lang === "ar" ? "الحضور" : "Attendance"}</SectionTitle>{data.records.length ? <ul>{data.records.slice(0, 100).map((item) => <li key={item._id}>{formatDate(item.date)} · {item.student?.firstName} {item.student?.lastName} · {attendanceStatusLabel(item.status)} · {item.checkIn ? new Date(item.checkIn).toLocaleTimeString(locale) : "—"}{item.checkOut ? (lang === "ar" ? " إلى " : " to ") + new Date(item.checkOut).toLocaleTimeString(locale) : ""}</li>)}</ul> : <p>{lang === "ar" ? "لا توجد سجلات حضور." : "No attendance records."}</p>}</section>
    <section><SectionTitle id="marks">{lang === "ar" ? "درجات الامتحانات" : "Exam marks"}</SectionTitle>{data.marks.length ? <ul>{data.marks.map((item) => <li key={item._id}>{item.student?.firstName} · {item.exam?.subject?.name || item.exam?.name}: {item.marks}/{item.exam?.maxMarks} ({item.letterGrade})</li>)}</ul> : <p>{lang === "ar" ? "لا توجد درجات امتحانات متاحة." : "No exam marks available."}</p>}</section>
    <section><SectionTitle id="nursing">{lang === "ar" ? "زيارات العيادة المدرسية" : "School clinic visits"}</SectionTitle>{data.clinicVisits.length ? <ul>{data.clinicVisits.map((item) => <li key={item._id}>{new Date(item.visitAt).toLocaleString(locale)} · {item.student?.firstName} {item.student?.lastName} · {item.reason}{item.actionTaken ? ` · ${item.actionTaken}` : ""}</li>)}</ul> : <p>{lang === "ar" ? "لا توجد زيارات عيادة مسجلة لأولادك." : "No clinic visits recorded for your children."}</p>}</section>
    <section><SectionTitle id="registers">{lang === "ar" ? "الإجازات المرضية" : "Sick leave certificates"}</SectionTitle>{data.sickLeaves.length ? <ul>{data.sickLeaves.map((item) => <li key={item._id}>{item.certificateNumber} · {item.student?.firstName} {item.student?.lastName} · {formatDate(item.fromDate)} {lang === "ar" ? "إلى" : "to"} {formatDate(item.toDate)} · {item.reason}{item.status === "cancelled" ? (lang === "ar" ? " · ملغاة" : " · Cancelled") : ""} <button type="button" onClick={() => setSelectedLeave(item)}>{lang === "ar" ? "عرض الشهادة" : "View certificate"}</button></li>)}</ul> : <p>{lang === "ar" ? "لا توجد إجازات مرضية مسجلة لأولادك." : "No sick leave certificates recorded for your children."}</p>}
    {selectedLeave && <div><SickLeaveCertificate leave={selectedLeave} lang={lang} /><div style={{display:"flex",gap:8,marginTop:12}}><button type="button" className="btn" onClick={() => printArea("print-certificate")}>{lang === "ar" ? "طباعة الشهادة" : "Print certificate"}</button><button type="button" className="btn btn-secondary" onClick={() => setSelectedLeave(null)}>{lang === "ar" ? "إغلاق" : "Close"}</button></div></div>}</section>
    <section><SectionTitle id="finance">{lang === "ar" ? "الفواتير" : "Invoices"}</SectionTitle>{data.invoices.length ? <ul>{data.invoices.map((item) => <li key={item._id}>{item.invoiceNumber} · {item.description} · {item.currency} {item.amount} · {lang === "ar" ? "المدفوع" : "paid"} {item.paidAmount} · {invoiceStatusLabel(item.status)} · {lang === "ar" ? "تاريخ الاستحقاق" : "due"} {formatDate(item.dueDate)}</li>)}</ul> : <p>{lang === "ar" ? "لا توجد فواتير." : "No invoices."}</p>}</section>
      </>
    )}
  </section>;
}
