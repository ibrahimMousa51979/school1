import { useEffect, useState } from "react";
import { ShieldCheck, Activity, Clock } from "lucide-react";
import api from "../api/axiosClient.js";

const actionLabels = {
  ar: { create: "إنشاء", update: "تعديل", delete: "حذف", login: "تسجيل دخول", logout: "تسجيل خروج", payment: "دفع", approve: "اعتماد", reject: "رفض", export: "تصدير", import: "استيراد", upload: "رفع", download: "تحميل" },
  en: { create: "Create", update: "Update", delete: "Delete", login: "Login", logout: "Logout", payment: "Payment", approve: "Approve", reject: "Reject", export: "Export", import: "Import", upload: "Upload", download: "Download" },
};

const entityLabels = {
  ar: { student: "طالب", teacher: "معلم", user: "مستخدم", parent: "ولي أمر", payment: "دفعة", announcement: "إعلان", document: "مستند", behavior: "سلوك", calendar: "تقويم", classroom: "فصل", stage: "مرحلة", subject: "مادة", grade: "درجة", attendance: "حضور", chat: "دردشة", message: "رسالة", transport: "مواصلات", bus: "حافلة", clinic: "عيادة", nursing: "تمريض" },
  en: { student: "Student", teacher: "Teacher", user: "User", parent: "Parent", payment: "Payment", announcement: "Announcement", document: "Document", behavior: "Behavior", calendar: "Calendar", classroom: "Classroom", stage: "Stage", subject: "Subject", grade: "Grade", attendance: "Attendance", chat: "Chat", message: "Message", transport: "Transport", bus: "Bus", clinic: "Clinic", nursing: "Nursing" },
};

export default function AuditLog({ currentUser }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const role = String(currentUser?.role || "").toLowerCase();

  const allowed = ["admin", "school_admin", "vice_principal", "accountant", "accounting_manager"].includes(role);

  useEffect(() => {
    if (!allowed) { setLoading(false); return; }
    let active = true;
    api.get("/school/audit-logs?limit=200")
      .then((r) => { if (active) setLogs(r.data.auditLogs || []); setLoading(false); })
      .catch((err) => { if (active) { setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل سجل التدقيق." : "Unable to load audit logs.")); setLoading(false); } });
    return () => { active = false; };
  }, [allowed, lang]);

  if (!allowed) {
    return (
      <section style={{ padding: 40, textAlign: "center", color: "#6a7e8c" }}>
        <ShieldCheck size={48} style={{ opacity: 0.4, marginBottom: 16 }} />
        <p>{lang === "ar" ? "غير مصرّح لك بعرض سجل التدقيق." : "You are not authorized to view audit logs."}</p>
      </section>
    );
  }
  if (loading) return <p className="state-msg loading-msg">{lang === "ar" ? "جارٍ تحميل سجل التدقيق..." : "Loading audit logs..."}</p>;
  if (error) return <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>;

  return (
    <section style={{ display: "grid", gap: "16px", padding: 20 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
        <Activity size={20} color="#176b49" />
        <h2 style={{ margin: 0 }}>{lang === "ar" ? "سجل التدقيق والمراجعة" : "Audit Log"}</h2>
      </header>

      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: "0.9rem" }}>{error}</p>}

      {logs.length === 0 && (
        <p className="state-msg empty-msg">{lang === "ar" ? "لا توجد سجلات تدقيق." : "No audit records."}</p>
      )}

      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "المستخدم" : "User"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "الإجراء" : "Action"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "العنصر" : "Entity"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "معرّف العنصر" : "Entity ID"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "الوقت" : "Timestamp"}</th>
              <th style={{ textAlign: "right", padding: 8, borderBottom: "1px solid #e2e8f0" }}>{lang === "ar" ? "عنوان IP" : "IP Address"}</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 8 }}>{log.user?.name || "-"} ({log.user?.employeeId || "-"})</td>
                <td style={{ padding: 8 }}>{actionLabels[lang][log.action] || log.action}</td>
                <td style={{ padding: 8 }}>{entityLabels[lang][String(log.entity || "").toLowerCase()] || log.entity}</td>
                <td style={{ padding: 8, fontFamily: "monospace", fontSize: "0.8rem" }}>{log.entityId}</td>
                <td style={{ padding: 8 }}>{new Date(log.timestamp).toLocaleString(lang === "ar" ? "ar-AE" : "en-US")}</td>
                <td style={{ padding: 8 }}>{log.ipAddress || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}