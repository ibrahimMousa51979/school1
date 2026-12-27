import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellRing, CalendarDays, CreditCard, ListChecks, Megaphone } from "lucide-react";
import api from "../api/axiosClient.js";

const typeIcons = { announcement: Megaphone, test: ListChecks, payment: CreditCard, calendar: CalendarDays, general: Bell };
const typeColors = { announcement: "#c026d3", test: "#5b21b6", payment: "#0d9488", calendar: "#e11d48", general: "#176b49" };

export default function NotificationBell({ language }) {
  const ar = language === "ar";
  const t = (a, e) => (ar ? a : e);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get("/school/notifications");
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch {
      // Bell stays quiet if notifications cannot load.
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(refresh);
    const timer = setInterval(refresh, 60000);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  async function markRead(item) {
    if (item.read) return;
    setItems((list) => list.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
    setUnread((count) => Math.max(0, count - 1));
    try { await api.patch(`/school/notifications/${item._id}/read`); } catch { /* keep local state */ }
  }
  async function markAllRead() {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnread(0);
    try { await api.post("/school/notifications/read-all"); } catch { /* keep local state */ }
  }

  const locale = ar ? "ar-AE" : language === "fr" ? "fr-FR" : language === "es" ? "es-ES" : language === "de" ? "de-DE" : "en-US";
  return <div className="profile-menu-wrap" ref={wrapRef}>
    <button type="button" className="navbar-icon-btn notification-bell" onClick={() => { setOpen((v) => !v); if (!open) void refresh(); }}
      aria-haspopup="menu" aria-expanded={open} aria-label={t("الإشعارات", "Notifications")} title={t("الإشعارات", "Notifications")}>
      {unread ? <BellRing size={18} /> : <Bell size={18} />}
      {unread > 0 && <span className="notification-badge">{unread > 99 ? "99+" : unread}</span>}
    </button>
    {open && <div className="profile-menu notification-menu" role="menu">
      <div className="notification-head">
        <strong>{t("الإشعارات", "Notifications")}</strong>
        {unread > 0 && <button type="button" onClick={markAllRead}>{t("تعليم الكل كمقروء", "Mark all as read")}</button>}
      </div>
      {!items.length
        ? <p className="notification-empty">{t("لا توجد إشعارات بعد.", "No notifications yet.")}</p>
        : items.map((item) => {
            const Icon = typeIcons[item.type] || Bell;
            return <button key={item._id} type="button" role="menuitem" className={item.read ? "notification-item" : "notification-item unread"} onClick={() => markRead(item)}>
              <span className="notification-icon" style={{ color: typeColors[item.type] || typeColors.general }}><Icon size={18} /></span>
              <span className="notification-text">
                <strong>{ar ? (item.titleAr || item.titleEn) : (item.titleEn || item.titleAr)}</strong>
                {(ar ? (item.bodyAr || item.bodyEn) : (item.bodyEn || item.bodyAr)) && <small>{ar ? (item.bodyAr || item.bodyEn) : (item.bodyEn || item.bodyAr)}</small>}
                <small className="notification-date">{new Date(item.createdAt).toLocaleString(locale)}</small>
              </span>
              {!item.read && <span className="notification-dot" aria-label={t("غير مقروء", "Unread")} />}
            </button>;
          })}
    </div>}
  </div>;
}
