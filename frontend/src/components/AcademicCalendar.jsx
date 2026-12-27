import { useEffect, useMemo, useState } from "react";
import { Calendar, Star, School, GraduationCap, Football, PartyPopper, ClipboardCheck, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import api from "../api/axiosClient.js";
import { todayLocal, academicYearFor, useToday } from "../utils/dates.js";

const typeIcons = {
  holiday: <Star size={16} color="#f59e0b" />,
  exam: <GraduationCap size={16} color="#176b49" />,
  test: <ClipboardCheck size={16} color="#0f766e" />,
  event: <School size={16} color="#1e40af" />,
  break: <Football size={16} color="#059669" />,
  parent_teacher: <PartyPopper size={16} color="#7c3aed" />,
  sports: <Football size={16} color="#059669" />,
  other: <Calendar size={16} color="#6b7280" />,
};

const typeLabels = {
  ar: { holiday: "إجازة", exam: "امتحان", test: "اختبار", event: "حدث", break: "إجازة منتصف الفصل", parent_teacher: "اجتماع أولياء الأمور والمعلمين", sports: "رياضة", other: "آخر" },
  en: { holiday: "Holiday", exam: "Exam", test: "Test", event: "Event", break: "Break", parent_teacher: "Parent-Teacher", sports: "Sports", other: "Other" },
};

const CREATOR_ROLES = ["admin", "school_admin", "vice_principal", "teacher"];

export default function AcademicCalendar({ currentUser }) {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const ar = lang === "ar";
  const t = (arabic, english) => (ar ? arabic : english);
  const locale = ar ? "ar-AE" : "en-US";
  const today = useToday();
  const [cursor, setCursor] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const emptyForm = () => ({ title: "", type: "event", startDate: todayLocal(), endDate: todayLocal(), location: "" });
  const [form, setForm] = useState(emptyForm);
  const canCreate = CREATOR_ROLES.includes(currentUser?.role);

  useEffect(() => {
    let active = true;
    const from = new Date(cursor.year, cursor.month - 1, 1);
    const to = new Date(cursor.year, cursor.month + 3, 0);
    api.get(`/school/calendar?limit=500&from=${todayLocal(from)}&to=${todayLocal(to)}`)
      .then((r) => { if (active) { setEvents(r.data.events || []); setLoading(false); } })
      .catch((err) => { if (active) { setError(err.response?.data?.message || t("تعذّر تحميل التقويم.", "Unable to load calendar.")); setLoading(false); } });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor.year, cursor.month]);

  const monthCells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const cells = [];
    for (let i = 0; i < first.getDay(); i += 1) cells.push(null);
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(cursor.year, cursor.month, day));
    return cells;
  }, [cursor]);

  const eventsOn = (date) => {
    const key = todayLocal(date);
    return events.filter((ev) => todayLocal(new Date(ev.startDate)) <= key && key <= todayLocal(new Date(ev.endDate)));
  };
  const upcoming = events.filter((e) => new Date(e.endDate) >= new Date(`${todayLocal(today)}T00:00:00`)).slice(0, 10);
  const moveMonth = (delta) => setCursor(({ year, month }) => {
    const d = new Date(year, month + delta, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  // 2026-11-01 is a Sunday, so this yields Sunday..Saturday names.
  const weekdayNames = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 1 + i).toLocaleDateString(locale, { weekday: "short" }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/school/calendar", {
        ...form,
        endDate: form.endDate || form.startDate,
        academicYear: academicYearFor(new Date(`${form.startDate}T12:00:00`)),
      });
      setEvents((prev) => [...prev, data.event].sort((a, b) => new Date(a.startDate) - new Date(b.startDate)));
      setForm(emptyForm());
      setNotice(t("تمت إضافة الحدث إلى التقويم.", "Event added to the calendar."));
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر إضافة الحدث.", "Unable to add the event."));
    } finally { setSaving(false); }
  }

  if (loading) return <p className="state-msg loading-msg">{t("جارٍ تحميل التقويم...", "Loading calendar...")}</p>;

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8, borderBottom: "1px solid #e2e8f0", paddingBottom: 10, flexWrap: "wrap" }}>
        <Calendar size={20} color="#176b49" />
        <h2 style={{ margin: 0 }}>{t("التقويم الأكاديمي", "Academic Calendar")}</h2>
        <span style={{ color: "#577080" }}>
          {t("اليوم", "Today")}: {today.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {" · "}{t("العام الدراسي", "Academic year")} {academicYearFor(today)}
        </span>
      </header>
      <p style={{ margin: 0, color: "#577080" }}>
        {t("التقويم تلقائي: الامتحانات ومواعيد الاختبارات تظهر فيه وحدها، واليوم الحالي مميز، وعطلة نهاية الأسبوع (السبت والأحد) مظللة.", "The calendar is automatic: exams and test dates appear by themselves, today is highlighted, and weekends (Saturday and Sunday) are shaded.")}
      </p>
      {notice && <p role="status" style={{ color: "#15803d", margin: 0 }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", margin: 0 }}>{error}</p>}

      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }} onClick={() => moveMonth(ar ? 1 : -1)} aria-label={t("الشهر السابق", "Previous month")}><ChevronLeft size={16} /></button>
        <strong style={{ fontSize: "1.05rem" }}>{new Date(cursor.year, cursor.month, 1).toLocaleDateString(locale, { month: "long", year: "numeric" })}</strong>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }} onClick={() => moveMonth(ar ? -1 : 1)} aria-label={t("الشهر التالي", "Next month")}><ChevronRight size={16} /></button>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }} onClick={() => setCursor({ year: today.getFullYear(), month: today.getMonth() })}>{t("اليوم", "Today")}</button>
      </div>

      <div style={{ overflowX: "auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(86px,1fr))", gap: 6, minWidth: 640 }}>
          {weekdayNames.map((name, i) => (
            <div key={name} style={{ textAlign: "center", fontWeight: 800, color: i === 0 || i === 6 ? "#b45309" : "#577080", padding: 4 }}>{name}</div>
          ))}
          {monthCells.map((date, index) => {
            if (!date) return <div key={`empty-${index}`} />;
            const isToday = todayLocal(date) === todayLocal(today);
            const isWeekend = [0, 6].includes(date.getDay());
            const dayEvents = eventsOn(date);
            return (
              <div key={todayLocal(date)} style={{
                minHeight: 84, border: isToday ? "2px solid #176b49" : "1px solid #e2e8f0", borderRadius: 10, padding: 6,
                background: isToday ? "#f0fdf4" : isWeekend ? "#fff7ed" : "#fff",
              }}>
                <div style={{ fontWeight: isToday ? 900 : 700, color: isToday ? "#176b49" : "#17364b" }}>
                  {date.getDate()}{isToday ? ` · ${t("اليوم", "Today")}` : ""}
                </div>
                {isWeekend && dayEvents.length === 0 && <div style={{ fontSize: ".72rem", color: "#b45309" }}>{t("عطلة نهاية الأسبوع", "Weekend")}</div>}
                {dayEvents.slice(0, 3).map((ev) => (
                  <div key={ev._id} title={ar && ev.titleAr ? ev.titleAr : ev.title} style={{
                    fontSize: ".72rem", background: "#e7f4ec", color: "#14532d", borderRadius: 6,
                    padding: "2px 5px", marginTop: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  }}>
                    {ar && ev.titleAr ? ev.titleAr : ev.title}
                  </div>
                ))}
                {dayEvents.length > 3 && <div style={{ fontSize: ".72rem", color: "#577080" }}>+{dayEvents.length - 3}</div>}
              </div>
            );
          })}
        </div>
      </div>

      {canCreate && (
        <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end" }}>
          <label className="field-label">{t("عنوان الحدث", "Event title")}
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("مثال: إجازة منتصف الفصل", "e.g. Mid-term break")} />
          </label>
          <label className="field-label">{t("النوع", "Type")}
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {Object.entries(typeLabels[lang]).filter(([value]) => value !== "test").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="field-label">{t("من تاريخ", "From")}
            <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value, endDate: form.endDate < e.target.value ? e.target.value : form.endDate })} />
          </label>
          <label className="field-label">{t("إلى تاريخ", "To")}
            <input type="date" required value={form.endDate} min={form.startDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </label>
          <label className="field-label">{t("المكان (اختياري)", "Location (optional)")}
            <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </label>
          <button className="btn" disabled={saving} style={{ marginTop: 0 }}><Plus size={16} /> {saving ? t("جارٍ الحفظ...", "Saving...") : t("إضافة حدث", "Add event")}</button>
        </form>
      )}

      <h3 style={{ margin: 0, fontSize: "0.95rem", color: "#577080" }}>{t("الأحداث القادمة", "Upcoming Events")}</h3>
      {upcoming.length === 0 && <p style={{ color: "#6a7e8c", textAlign: "center", margin: 0 }}>{t("لا توجد أحداث قادمة.", "No upcoming events.")}</p>}
      <div style={{ display: "grid", gap: 10 }}>
        {upcoming.map((ev) => {
          const title = ar && ev.titleAr ? ev.titleAr : ev.title;
          const desc = ar && ev.descriptionAr ? ev.descriptionAr : ev.description;
          const start = new Date(ev.startDate).toLocaleDateString(locale);
          const end = new Date(ev.endDate).toLocaleDateString(locale);
          return (
            <div key={ev._id} style={{ display: "flex", alignItems: "center", gap: 12, padding: 12, border: "1px solid #e2e8f0", borderRadius: 10, background: "#fff" }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: "#f1f5f9", display: "grid", placeItems: "center", color: "#176b49" }}>
                {typeIcons[ev.type] || typeIcons.other}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>
                  {title}
                  {ev.auto && <span style={{ marginInlineStart: 8, background: "#e7f4ec", color: "#176b49", borderRadius: 6, padding: "1px 7px", fontSize: ".72rem", fontWeight: 700 }}>{t("تلقائي", "Automatic")}</span>}
                </div>
                <div style={{ fontSize: "0.85rem", color: "#6a7e8c" }}>{typeLabels[lang][ev.type] || ev.type} · {start}{start !== end ? ` ${t("إلى", "to")} ${end}` : ""}</div>
                {desc && <div style={{ fontSize: "0.8rem", color: "#577080", marginTop: 4 }}>{desc}</div>}
              </div>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8", whiteSpace: "nowrap" }}>{ev.academicYear}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
