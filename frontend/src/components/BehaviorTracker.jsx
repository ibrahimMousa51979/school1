import { useEffect, useState } from "react";
import { ThumbsUp, ThumbsDown, AlertCircle, CheckCircle } from "lucide-react";
import api from "../api/axiosClient.js";

const categoryLabels = {
  ar: { academic: "أكاديمي", attendance: "الحضور", behavior: "سلوك", uniform: "الزي المدرسي", bullying: "التنمّر", honesty: "أمانة", helpfulness: "مساعدة", leadership: "قيادة", participation: "مشاركة", other: "آخر" },
  en: { academic: "Academic", attendance: "Attendance", behavior: "Behavior", uniform: "Uniform", bullying: "Bullying", honesty: "Honesty", helpfulness: "Helpfulness", leadership: "Leadership", participation: "Participation", other: "Other" },
};

export default function BehaviorTracker({ currentUser }) {
  const [behaviors, setBehaviors] = useState([]);
  const [summary, setSummary] = useState({ positive: 0, negative: 0, byCategory: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const me = currentUser?._id || currentUser?.id || "";
  const role = String(currentUser?.role || "").toLowerCase();

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/school/behavior?limit=100"),
      api.get("/school/behavior/summary"),
    ])
      .then(([bRes, sRes]) => {
        if (active) {
          setBehaviors(bRes.data.behaviors || []);
          setSummary(sRes.data || { positive: 0, negative: 0, byCategory: [] });
          setLoading(false);
        }
      })
      .catch((err) => { if (active) { setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل بيانات السلوك." : "Unable to load behavior data.")); setLoading(false); } });
    return () => { active = false; };
  }, [role, lang]);

  if (loading) return <p className="state-msg loading-msg">{lang === "ar" ? "جارٍ تحميل سجل السلوك..." : "Loading behavior records..."}</p>;
  if (error) return <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>;

  return (
    <section style={{ display: "grid", gap: "16px", padding: 20 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
        <div style={{ display: "flex", gap: 4 }}><ThumbsUp size={18} color="#16a34a" /><ThumbsDown size={18} color="#dc2626" /></div>
        <h2 style={{ margin: 0 }}>{lang === "ar" ? "سجل السلوك والانضباط" : "Behavior & Discipline Tracker"}</h2>
      </header>

      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: "0.9rem" }}>{error}</p>}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12, marginBottom: 16 }}>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: "0.8rem", color: "#16a34a", fontWeight: 700 }}><CheckCircle size={16} /> {lang === "ar" ? "إيجابي" : "Positive"}</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{summary.positive}</div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: 16, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: "0.8rem", color: "#dc2626", fontWeight: 700 }}><AlertCircle size={16} /> {lang === "ar" ? "سلبي" : "Negative"}</div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{summary.negative}</div>
        </div>
      </section>

      <h3 style={{ margin: "0 0 10px 0", fontSize: "0.9rem", color: "#577080" }}>{lang === "ar" ? "أحدث السجلات" : "Recent Records"}</h3>

      {behaviors.length === 0 && (
        <p className="state-msg empty-msg">{lang === "ar" ? "لا توجد سجلات سلوك مسجلة." : "No behavior records."}</p>
      )}

      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "الطالب" : "Student"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "النوع" : "Type"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "الفئة" : "Category"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "العنوان" : "Title"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "النقاط" : "Points"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "التاريخ" : "Date"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "سجّلها" : "Recorded By"}</th>
            </tr>
          </thead>
          <tbody>
            {behaviors.map((b) => (
              <tr key={b._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>{b.student?.firstName} {b.student?.lastName} ({b.student?.admissionNumber})</td>
                <td style={{ padding: 8 }}>{b.type === "positive" ? <CheckCircle size={12} color="#16a34a" /> : <AlertCircle size={12} color="#dc2626" />} {lang === "ar" ? (b.type === "positive" ? "إيجابي" : b.type === "negative" ? "سلبي" : b.type) : (b.type === "positive" ? "Positive" : b.type === "negative" ? "Negative" : b.type)}</td>
                <td style={{ padding: 8 }}>{categoryLabels[lang][b.category] || b.category}</td>
                <td style={{ padding: 8 }}>{b.title}</td>
                <td style={{ padding: 8 }}>{b.points}</td>
                <td style={{ padding: 8 }}>{new Date(b.date).toLocaleDateString(lang === "ar" ? "ar-AE" : "en-US")}</td>
                <td style={{ padding: 8 }}>{b.recordedBy?.name || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}