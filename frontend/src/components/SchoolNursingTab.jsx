import { useCallback, useEffect, useState } from "react";
import { HeartPulse, Search } from "lucide-react";
import api from "../api/axiosClient.js";

const outcomes = {
  returned_to_class: { ar: "العودة إلى الفصل", en: "Returned to class" },
  sent_home: { ar: "العودة إلى المنزل", en: "Sent home" },
  referred_for_help: { ar: "طلب مساعدة / إحالة", en: "Help requested / referral" },
};
const card = { background: "#fff", border: "1px solid #dbe4e8", borderRadius: 12, padding: 18 };

// Local "now" formatted for <input type="datetime-local">.
function nowLocalInput() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
const emptyForm = () => ({
  student: "", reason: "", actionTaken: "", guardianContacted: false,
  disposition: "returned_to_class", visitAt: nowLocalInput(),
});
const emptySearch = { q: "", from: "", to: "", timeFrom: "", timeTo: "" };

export default function SchoolNursingTab({ user }) {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const t = (a, e) => (lang === "ar" ? a : e);
  const locale = lang === "ar" ? "ar-AE" : "en-US";
  const [students, setStudents] = useState([]);
  const [visits, setVisits] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState(emptySearch);
  const searching = Object.values(search).some(Boolean);

  const load = useCallback(async (filters = emptySearch) => {
    setLoading(true);
    try {
      const params = { tzOffset: new Date().getTimezoneOffset() };
      for (const [key, value] of Object.entries(filters)) if (value) params[key] = value;
      const { data } = await api.get("/school/clinic", { params });
      setStudents(data.students || []);
      setVisits(data.visits || []);
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || t("تعذّر تحميل سجل العيادة.", "Unable to load the clinic record."));
    } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { void load(); }, [load]);
  // Live search as filters change (debounced).
  useEffect(() => {
    const timer = setTimeout(() => { void load(search); }, 400);
    return () => clearTimeout(timer);
  }, [search, load]);

  const change = (e) => {
    const { name, value, checked, type } = e.target;
    setForm((old) => ({ ...old, [name]: type === "checkbox" ? checked : value }));
  };
  const changeSearch = (e) => setSearch((old) => ({ ...old, [e.target.name]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      await api.post("/school/clinic/visits", {
        ...form,
        visitAt: form.visitAt ? new Date(form.visitAt).toISOString() : undefined,
      });
      setForm(emptyForm());
      setNotice(t("تم حفظ الزيارة في سجل المرضى.", "The visit has been saved in the patient register."));
      await load(search);
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حفظ الزيارة.", "Unable to save the visit."));
    } finally { setSaving(false); }
  }

  const headers = t(
    ["التاريخ", "الوقت", "الطالب", "الفصل", "سبب الزيارة", "العلاج / الإجراء", "ولي الأمر", "النتيجة", "الممرض/ة", "إجازة مرضية"],
    ["Date", "Time", "Student", "Class", "Reason", "Treatment / action", "Guardian", "Outcome", "Nurse", "Sick leave"],
  );
  const issueSickLeave = (visit) => {
    sessionStorage.setItem("sickLeavePrefill", JSON.stringify({
      student: visit.student?._id || visit.student, clinicVisit: visit._id, reason: visit.reason || "",
    }));
    window.dispatchEvent(new CustomEvent("school:open-panel", { detail: "registers" }));
  };

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <header style={card}>
        <h2><HeartPulse /> {t("العيادة المدرسية والتمريض — سجل المرضى", "School clinic and nursing — patient register")}</h2>
        <p>{t("سجل مختصر لزيارات العيادة؛ لا تكتب تشخيصًا أو تفاصيل طبية حساسة هنا.", "A brief clinic visit register; do not write a diagnosis or sensitive medical details here.")}</p>
        <small>{t("هذه الصفحة متاحة للتمريض وإدارة المدرسة. من غير بحث يعرض السجل آخر 90 يومًا.", "Access is for nursing staff and school management. Without a search, the register shows the last 90 days.")}</small>
      </header>

      <form onSubmit={save} style={{ ...card, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
        <label>{t("الطالب", "Student")}
          <select name="student" value={form.student} onChange={change} required aria-label={t("الطالب", "Student")}>
            <option value="">{t("اختر الطالب", "Select a student")}</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>
                {s.admissionNumber} · {s.firstName} {s.lastName} · {s.classroom?.name || ""}
              </option>
            ))}
          </select>
        </label>
        <label>{t("تاريخ ووقت الزيارة", "Visit date and time")}
          <input type="datetime-local" name="visitAt" value={form.visitAt} onChange={change} required />
        </label>
        <label>{t("سبب الزيارة", "Reason for visit")}
          <input name="reason" value={form.reason} onChange={change} minLength={2} maxLength={250} required
            placeholder={t("اكتب سبب الزيارة", "Enter the reason for the visit")} />
        </label>
        <label>{t("العلاج / الإجراء المتخذ", "Treatment / action taken")}
          <input name="actionTaken" value={form.actionTaken} onChange={change} maxLength={250}
            placeholder={t("اكتب العلاج أو الإجراء", "Enter the treatment or action")} />
        </label>
        <label>{t("النتيجة", "Outcome")}
          <select name="disposition" value={form.disposition} onChange={change} aria-label={t("النتيجة", "Outcome")}>
            <option value="returned_to_class">{outcomes.returned_to_class[lang]}</option>
            <option value="sent_home">{outcomes.sent_home[lang]}</option>
            <option value="referred_for_help">{outcomes.referred_for_help[lang]}</option>
          </select>
        </label>
        <label>
          <input type="checkbox" name="guardianContacted" checked={form.guardianContacted} onChange={change} />{" "}
          {t("تم التواصل مع ولي الأمر", "Guardian contacted")}
        </label>
        <button className="btn" disabled={saving}>
          {saving ? t("جارٍ الحفظ…", "Saving…") : t("حفظ الزيارة", "Save visit")}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}

      <section style={card}>
        <h3><Search size={18} /> {t("البحث في سجل المرضى", "Search the patient register")}</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
          <label>{t("اسم الطالب أو رقمه", "Student name or ID")}
            <input type="search" name="q" value={search.q} onChange={changeSearch}
              placeholder={t("ابحث بالاسم...", "Search by name...")} />
          </label>
          <label>{t("من تاريخ", "From date")}
            <input type="date" name="from" value={search.from} onChange={changeSearch} />
          </label>
          <label>{t("إلى تاريخ", "To date")}
            <input type="date" name="to" value={search.to} onChange={changeSearch} />
          </label>
          <label>{t("من وقت", "From time")}
            <input type="time" name="timeFrom" value={search.timeFrom} onChange={changeSearch} />
          </label>
          <label>{t("إلى وقت", "To time")}
            <input type="time" name="timeTo" value={search.timeTo} onChange={changeSearch} />
          </label>
          {searching && (
            <button type="button" className="btn btn-secondary" onClick={() => setSearch(emptySearch)}>
              {t("مسح البحث", "Clear search")}
            </button>
          )}
        </div>
      </section>

      <section style={card}>
        <h3>
          {searching ? t("نتائج البحث", "Search results") : t("سجل زيارات العيادة", "Clinic visit register")}
          {` (${visits.length})`}
          {user?.name ? ` · ${user.name}` : ""}
        </h3>
        {loading
          ? <p>{t("جارٍ التحميل…", "Loading…")}</p>
          : !visits.length
            ? <p>{searching
                ? t("لا توجد زيارات مطابقة للبحث.", "No visits match this search.")
                : t("لا توجد زيارات مسجلة.", "No visits recorded.")}</p>
            : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%" }}>
                  <thead><tr>{headers.map((x) => <th key={x}>{x}</th>)}</tr></thead>
                  <tbody>
                    {visits.map((v) => {
                      const when = new Date(v.visitAt);
                      const cells = [
                        when.toLocaleDateString(locale),
                        when.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }),
                        `${v.student?.firstName || ""} ${v.student?.middleName || ""} ${v.student?.lastName || ""}`.replace(/\s+/g, " ").trim()
                          + (v.student?.admissionNumber ? ` · ${v.student.admissionNumber}` : ""),
                        [v.student?.classroom?.name, v.student?.classroom?.section].filter(Boolean).join(" · ") || "—",
                        v.reason,
                        v.actionTaken || "—",
                        v.guardianContacted ? t("تم التواصل", "Contacted") : t("لا", "No"),
                        outcomes[v.disposition]?.[lang] || v.disposition,
                        v.attendedBy?.name || "",
                      ];
                      return <tr key={v._id}>{cells.map((x, i) => <td key={i}>{x}</td>)}<td><button type="button" className="btn btn-secondary" onClick={() => issueSickLeave(v)}>{t("استخراج إجازة", "Issue sick leave")}</button></td></tr>;
                    })}
                  </tbody>
                </table>
              </div>
            )}
      </section>
    </section>
  );
}
