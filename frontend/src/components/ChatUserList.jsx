import { useEffect, useState } from "react";
import { User, UserGroup, ShieldCheck, Bot } from "lucide-react";
import api from "../api/axiosClient.js";

const roleLabels = {
  ar: {
    admin: "مدير النظام", school_admin: "مدير المدرسة/ مديرة المدرسة", vice_principal: "نائب المدير",
    teacher: "معلم", supervisor: "مشرف", floor_supervisor: "مشرف طابق",
    transport_manager: "مدير النقل", bus_supervisor: "مشرف حافلة", driver: "سائق",
    accountant: "محاسب", accounting_manager: "مدير المحاسبة", receptionist: "موظف استقبال",
    security: "مسؤول الأمن", cleaner: "عامل نظافة", nurse: "ممرض", parent: "ولي أمر", student: "طالب", guardian: "ولي أمر",
  },
  en: {
    admin: "System Admin", school_admin: "School Principal", vice_principal: "Vice Principal",
    teacher: "Teacher", supervisor: "Supervisor", floor_supervisor: "Floor Supervisor",
    transport_manager: "Transport Manager", bus_supervisor: "Bus Supervisor", driver: "Driver",
    accountant: "Accountant", accounting_manager: "Accounting Manager", receptionist: "Receptionist",
    security: "Security", cleaner: "Cleaner", nurse: "Nurse", parent: "Parent", student: "Student", guardian: "Guardian",
  },
};

export default function ChatUserList({ onSelectUser }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";

  useEffect(() => {
    let active = true;
    api.get("/school/chat/users").then((r) => {
      if (active) setUsers(r.data.users || []);
    }).catch((err) => {
      if (active) setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل جهات الاتصال." : "Unable to load chat contacts."));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [lang]);

  if (loading) return <p className="state-msg loading-msg">{lang === "ar" ? "جارٍ تحميل جهات الاتصال..." : "Loading chat contacts..."}</p>;
  if (error) return <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>;

  const labels = roleLabels[lang];
  return (
    <section style={{ display: "grid", gap: "12px" }}>
      <h3 style={{ margin: 0, fontSize: "1rem", color: "#577080" }}>
        {(lang === "ar" ? "جهات الاتصال المتاحة للدردشة" : "Available chat contacts")}
      </h3>
      <div style={{ display: "grid", gap: 8 }}>
        {users.map((u) => (
          <button
            key={u._id}
            type="button"
            onClick={() => onSelectUser(u)}
            style={{
              display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
              border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff",
              color: "#17364b", cursor: "pointer", fontSize: "0.95rem",
              transition: "all 0.2s",
            }}
          >
            <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#e7eef2", display: "grid", placeItems: "center", fontWeight: 700, color: "#176b49" }}>
              {String(u.name || "").charAt(0).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{u.name}</div>
              <div style={{ fontSize: "0.78rem", color: "#6a7e8c", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {labels[u.role] || u.role}
              </div>
            </div>
            <ShieldCheck size={14} color="#16a34a" />
          </button>
        ))}
        {users.length === 0 && <p style={{ color: "#6a7e8c", fontSize: "0.9rem" }}>{lang === "ar" ? "لا توجد جهات اتصال متاحة." : "No chat contacts available."}</p>}
      </div>
    </section>
  );
}
