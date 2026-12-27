import { useEffect, useState } from "react";
import { FileText, Download, Upload, ShieldCheck } from "lucide-react";
import api from "../api/axiosClient.js";

const categoryLabels = {
  ar: { student_record: "سجل الطالب", medical: "طبي", admission: "قبول", report: "تقرير", policy: "سياسة", other: "آخر" },
  en: { student_record: "Student Record", medical: "Medical", admission: "Admission", report: "Report", policy: "Policy", other: "Other" },
};

export default function DocumentManager({ currentUser }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";

  useEffect(() => {
    let active = true;
    api.get("/school/documents?limit=100")
      .then((r) => { if (active) setDocuments(r.data.documents || []); setLoading(false); })
      .catch((err) => { if (active) { setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل المستندات." : "Unable to load documents.")); setLoading(false); } });
    return () => { active = false; };
  }, [lang]);

  const downloadDoc = async (doc) => {
    try {
      await api.post(`/school/documents/${doc._id}/access`);
      if (/^https?:\/\//i.test(doc.fileUrl||"")) window.open(doc.fileUrl, "_blank", "noopener,noreferrer");
      setNotice(lang === "ar" ? "تم تسجيل الوصول إلى المستند." : "Document access logged.");
    } catch (e) {
      setError(lang === "ar" ? "تعذّر تسجيل الوصول إلى المستند." : "Unable to log access.");
    }
  };

  if (loading) return <p className="state-msg loading-msg">{lang === "ar" ? "جارٍ تحميل المستندات..." : "Loading documents..."}</p>;
  if (error) return <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>;

  return (
    <section style={{ display: "grid", gap: "16px", padding: 20 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
        <FileText size={20} color="#176b49" />
        <h2 style={{ margin: 0 }}>{lang === "ar" ? "إدارة المستندات والسجلات" : "Document & Records Manager"}</h2>
      </header>

      {notice && <p style={{ color: "#15803d", fontSize: "0.9rem" }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: "0.9rem" }}>{error}</p>}

      {documents.length === 0 && (
        <p className="state-msg empty-msg">{lang === "ar" ? "لا توجد مستندات متاحة." : "No documents available."}</p>
      )}

      <div style={{ display: "grid", gap: 10 }}>
        {documents.map((doc) => {
          const cl = categoryLabels[lang][doc.category] || doc.category;
          return (
            <div
              key={doc._id}
              style={{
                display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                padding: 12, border: "1px solid #e2e8f0", borderRadius: 10, background: "#fff",
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FileText size={18} color="#6b7280" />
                  <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{doc.title}</div>
                </div>
                <div style={{ fontSize: "0.8rem", color: "#6a7e8c" }}>{cl} · {doc.fileName} · {Math.round((doc.fileSize || 0) / 1024)} {lang === "ar" ? "كيلوبايت" : "KB"}</div>
                {doc.student && <div style={{ fontSize: "0.8rem", color: "#6a7e8c" }}>{lang === "ar" ? "الطالب:" : "Student:"} {doc.student?.firstName} {doc.student?.lastName}</div>}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => downloadDoc(doc)}
                  style={{
                    background: "#f1f5f9", border: "1px solid #cbd5e1", borderRadius: 6, padding: "6px 10px",
                    cursor: "pointer", fontSize: "0.85rem", color: "#17364b",
                  }}
                >
                  <Download size={14} /> {lang === "ar" ? "تحميل" : "Download"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}