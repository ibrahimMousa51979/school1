import { useEffect, useState } from "react";
import { Bell, Pin, Clock, User, ShieldAlert } from "lucide-react";
import api from "../api/axiosClient.js";

const priorityLabels = {
  ar: { low: "منخفضة", normal: "عادية", high: "عالية", urgent: "عاجلة" },
  en: { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" },
};

const audienceLabels = {
  ar: { all: "الجميع", parents: "أولياء الأمور", students: "الطلاب", teachers: "المعلمون", staff: "الموظفون", admin: "الإدارة", stage: "مرحلة معينة", classroom: "فصل معين" },
  en: { all: "All", parents: "Parents", students: "Students", teachers: "Teachers", staff: "Staff", admin: "Admin", stage: "Stage", classroom: "Classroom" },
};

export default function Announcements({ currentUser }) {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const me = currentUser?._id || currentUser?.id || "";

  useEffect(() => {
    let active = true;
    api.get(`/school/announcements?limit=100`)
      .then((r) => { if (active) setAnnouncements(r.data.announcements || []); setLoading(false); })
      .catch((err) => { if (active) { setError(err.response?.data?.message || (lang === "ar" ? "تعذّر تحميل الإعلانات." : "Unable to load announcements.")); setLoading(false); } });
    return () => { active = false; };
  }, [currentUser?.role, lang]);

  const markRead = async (id) => {
    try {
      await api.post(`/school/announcements/${id}/read`);
      setAnnouncements((prev) => prev.map((a) => (a._id === id ? { ...a, readBy: [...(a.readBy || []), me] } : a)));
      setNotice(lang === "ar" ? "تم تعليم الإعلان كمقروء." : "Marked as read.");
    } catch (e) {
      setError(lang === "ar" ? "تعذّر تعليم الإعلان كمقروء." : "Unable to mark as read.");
    }
  };

  const isRead = (a) => (a.readBy || []).includes(me);
  const isExpired = (a) => a.expiresAt && new Date(a.expiresAt) < new Date();

  if (loading) return <p className="state-msg loading-msg">{lang === "ar" ? "جارٍ تحميل الإعلانات..." : "Loading announcements..."}</p>;
  if (error) return <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>;

  const activeAnnouncements = announcements.filter((a) => !isExpired(a));

  return (
    <section style={{ display: "grid", gap: "16px", padding: 20 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
        <Bell size={20} color="#176b49" />
        <h2 style={{ margin: 0 }}>{lang === "ar" ? "النشرات والإعلانات المدرسية" : "School Announcements"}</h2>
      </header>

      {notice && <p style={{ color: "#15803d", fontSize: "0.9rem" }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", fontSize: "0.9rem" }}>{error}</p>}

      {activeAnnouncements.length === 0 && (
        <p className="state-msg empty-msg">{lang === "ar" ? "لا توجد إعلانات في الوقت الحالي." : "No announcements at the moment."}</p>
      )}

      <div style={{ display: "grid", gap: 12 }}>
        {activeAnnouncements.map((ann) => {
          const pl = priorityLabels[lang][ann.priority] || ann.priority;
          const al = audienceLabels[lang][ann.audience?.[0] || "all"] || ann.audience?.[0] || "all";
          const title = lang === "ar" && ann.titleAr ? ann.titleAr : ann.title;
          const content = lang === "ar" && ann.contentAr ? ann.contentAr : ann.content;
          return (
            <div
              key={ann._id}
              style={{
                border: `1px solid ${isRead(ann) ? "#e2e8f0" : "#176b49"}`,
                borderRadius: 10,
                padding: 14,
                background: isRead(ann) ? "#fff" : "#f0fdf4",
                position: "relative",
              }}
            >
              {ann.isPinned && <div style={{ position: "absolute", top: 10, right: 10, background: "#d97706", color: "#fff", fontSize: "0.7rem", padding: "2px 6px", borderRadius: 4 }}>{lang === "ar" ? "مثبّت" : "Pinned"}</div>}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 6 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1rem" }}>{title}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: "#6a7e8c", marginTop: 4 }}>
                    <Pin size={12} fill="#d97706" /> <span>{pl}</span>
                    <User size={12} /> <span>{al}</span>
                    <Clock size={12} /> <span>{new Date(ann.publishAt).toLocaleDateString(lang === "ar" ? "ar-AE" : "en-US")}</span>
                  </div>
                </div>
                {!isRead(ann) && <ShieldAlert size={16} color="#176b49" />}
              </div>
              <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6, color: "#17364b", marginBottom: 10 }}>{content}</div>
              {/^https?:\/\//i.test(ann.attachmentUrl||"") && (
                <div style={{ fontSize: "0.85rem", color: "#577080", marginBottom: 8 }}>
                  📎 <a href={ann.attachmentUrl} target="_blank" rel="noreferrer" style={{ color: "#176b49", textDecoration: "underline" }}>{lang === "ar" ? "عرض المرفق" : "View attachment"}</a>
                </div>
              )}
              <button
                type="button"
                onClick={() => markRead(ann._id)}
                disabled={isRead(ann)}
                style={{
                  background: "#176b49", color: "#fff", border: 0, borderRadius: 6, padding: "6px 12px",
                  fontSize: "0.85rem", cursor: isRead(ann) ? "not-allowed" : "pointer", opacity: isRead(ann) ? 0.5 : 1,
                }}
              >
                {isRead(ann) ? (lang === "ar" ? "مقروء" : "Read") : (lang === "ar" ? "تعليم كمقروء" : "Mark as read")}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}