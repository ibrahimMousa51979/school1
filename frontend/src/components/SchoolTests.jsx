import { useEffect, useState } from "react";
import { ClipboardCheck, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import api from "../api/axiosClient.js";
import { todayLocal } from "../utils/dates.js";

const CREATOR_ROLES = ["admin", "school_admin", "vice_principal", "teacher"];
const LEADER_ROLES = ["admin", "school_admin", "vice_principal"];

export default function SchoolTests({ currentUser }) {
  const lang = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const ar = lang === "ar";
  const t = (arabic, english) => (ar ? arabic : english);
  const me = currentUser?._id || currentUser?.id || "";
  const canCreate = CREATOR_ROLES.includes(currentUser?.role);

  const [tests, setTests] = useState([]);
  const [options, setOptions] = useState({ stages: [], classes: [], subjects: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [openTest, setOpenTest] = useState(null);
  const [editing, setEditing] = useState(null);
  const emptyForm = { title: "", description: "", subject: "", stage: "", classroom: "", formUrl: "", dueAt: todayLocal(), isPublished: true };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    let active = true;
    const requests = [api.get("/school/tests")];
    if (canCreate) requests.push(api.get("/school/tests/options"));
    Promise.allSettled(requests).then(([testsResult, optionsResult]) => {
      if (!active) return;
      if (testsResult.status === "fulfilled") setTests(testsResult.value.data.tests || []);
      else setError(testsResult.reason?.response?.data?.message || t("تعذّر تحميل الاختبارات.", "Unable to load tests."));
      if (optionsResult?.status === "fulfilled") setOptions(optionsResult.value.data);
      setLoading(false);
    });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canCreate]);

  const setValue = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const payload = { ...form, dueAt: form.dueAt || null };
      if (editing) {
        const { data } = await api.patch(`/school/tests/${editing}`, payload);
        setTests((prev) => prev.map((item) => (item._id === editing ? data.test : item)));
        setNotice(t("تم تحديث الاختبار.", "Test updated."));
      } else {
        const { data } = await api.post("/school/tests", payload);
        setTests((prev) => [data.test, ...prev]);
        setNotice(t("تمت إضافة الاختبار.", "Test added."));
      }
      setForm(emptyForm); setEditing(null);
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حفظ الاختبار. تأكد أن الرابط رابط نموذج Google Forms صحيح.", "Unable to save the test. Check that the link is a valid Google Forms link."));
    } finally { setSaving(false); }
  }

  function startEdit(test) {
    setEditing(test._id);
    setForm({
      title: test.title || "", description: test.description || "",
      subject: test.subject?._id || "", stage: test.stage?._id || "",
      classroom: test.classroom?._id || "", formUrl: test.formUrl || "",
      dueAt: test.dueAt ? String(test.dueAt).slice(0, 10) : "",
      isPublished: test.isPublished !== false,
    });
    setOpenTest(null);
  }

  async function remove(test) {
    if (!window.confirm(t(`حذف اختبار «${test.title}»؟`, `Delete test "${test.title}"?`))) return;
    setError(""); setNotice("");
    try {
      await api.delete(`/school/tests/${test._id}`);
      setTests((prev) => prev.filter((item) => item._id !== test._id));
      if (openTest?._id === test._id) setOpenTest(null);
      setNotice(t("تم حذف الاختبار.", "Test deleted."));
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حذف الاختبار.", "Unable to delete the test."));
    }
  }

  const subjectName = (subject) => (ar ? subject?.nameAr || subject?.name : subject?.nameEn || subject?.name);
  const targetLabel = (test) => [
    subjectName(test.subject),
    test.stage?.name,
    test.classroom ? `${test.classroom.name} ${test.classroom.section || ""}`.trim() : "",
  ].filter(Boolean).join(" · ") || t("للجميع", "For everyone");
  const canEdit = (test) => canCreate && (String(test.author?._id || test.author) === String(me) || LEADER_ROLES.includes(currentUser?.role));

  if (loading) return <p className="state-msg loading-msg">{t("جارٍ تحميل الاختبارات...", "Loading tests...")}</p>;

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <ClipboardCheck size={20} color="#176b49" />
        <h2 style={{ margin: 0 }}>{t("الاختبارات", "Tests")}</h2>
      </header>
      <p style={{ margin: 0, color: "#577080" }}>{t("اختبارات من نماذج Google Forms، تُفتح داخل الصفحة. النتائج والتصحيح عند المعلم في حسابه على Google.", "Tests from Google Forms, opened inside this page. Results and grading stay with the teacher in their Google account.")}</p>
      {notice && <p role="status" style={{ color: "#15803d", margin: 0 }}>{notice}</p>}
      {error && <p role="alert" style={{ color: "#b91c1c", margin: 0 }}>{error}</p>}

      {canCreate && (
        <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10, alignItems: "end" }}>
          <label className="field-label">{t("عنوان الاختبار", "Test title")}
            <input required value={form.title} onChange={(e) => setValue("title", e.target.value)} placeholder={t("مثال: اختبار الرياضيات - الوحدة الأولى", "e.g. Maths test - Unit 1")} />
          </label>
          <label className="field-label">{t("رابط نموذج Google Forms", "Google Forms link")}
            <input required type="url" dir="ltr" value={form.formUrl} onChange={(e) => setValue("formUrl", e.target.value)} placeholder="https://forms.gle/..." />
          </label>
          <label className="field-label">{t("المادة (اختياري)", "Subject (optional)")}
            <select value={form.subject} onChange={(e) => setValue("subject", e.target.value)}>
              <option value="">{t("اختر...", "Choose...")}</option>
              {options.subjects.map((s) => <option key={s._id} value={s._id}>{subjectName(s)}</option>)}
            </select>
          </label>
          <label className="field-label">{t("المرحلة (اختياري)", "Stage (optional)")}
            <select value={form.stage} onChange={(e) => setValue("stage", e.target.value)}>
              <option value="">{t("كل المراحل", "All stages")}</option>
              {options.stages.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          </label>
          <label className="field-label">{t("الفصل (اختياري)", "Class (optional)")}
            <select value={form.classroom} onChange={(e) => setValue("classroom", e.target.value)}>
              <option value="">{t("كل الفصول", "All classes")}</option>
              {options.classes.map((c) => <option key={c._id} value={c._id}>{c.name} {c.section}</option>)}
            </select>
          </label>
          <label className="field-label">{t("تاريخ الاختبار / آخر موعد", "Test date / due date")}
            <input type="date" value={form.dueAt} onChange={(e) => setValue("dueAt", e.target.value)} />
          </label>
          <label className="field-label">{t("وصف قصير (اختياري)", "Short description (optional)")}
            <input value={form.description} onChange={(e) => setValue("description", e.target.value)} />
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
            <input type="checkbox" checked={form.isPublished} onChange={(e) => setValue("isPublished", e.target.checked)} />
            {t("منشور (يظهر للطلاب وأولياء الأمور)", "Published (visible to students and parents)")}
          </label>
          <button className="btn" disabled={saving} style={{ marginTop: 0 }}>
            {editing ? <Pencil size={16} /> : <Plus size={16} />} {saving ? t("جارٍ الحفظ...", "Saving...") : editing ? t("حفظ التعديل", "Save changes") : t("إضافة الاختبار", "Add test")}
          </button>
          {editing && <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }} onClick={() => { setEditing(null); setForm(emptyForm); }}>{t("إلغاء التعديل", "Cancel editing")}</button>}
          <p style={{ gridColumn: "1 / -1", margin: 0, color: "#577080", fontSize: ".9rem" }}>
            {t("للحصول على الرابط: افتح النموذج في Google Forms ثم «إرسال» ثم أيقونة الرابط ثم «نسخ»، والصقه هنا. لا تلصق رابط التعديل.", "To get the link: open the form in Google Forms, click Send, then the link icon, then Copy, and paste it here. Do not paste the edit link.")}
          </p>
        </form>
      )}

      {tests.length === 0 && <p className="state-msg empty-msg">{t("لا توجد اختبارات في الوقت الحالي.", "No tests at the moment.")}</p>}

      <div style={{ display: "grid", gap: 12 }}>
        {tests.map((test) => (
          <article key={test._id} style={{ border: "1px solid #dbe6ee", borderRadius: 12, padding: 16, background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "start" }}>
              <div>
                <strong>{test.title}</strong>
                {!test.isPublished && <span style={{ marginInlineStart: 8, background: "#fef3c7", color: "#92400e", borderRadius: 6, padding: "2px 8px", fontSize: ".8rem", fontWeight: 700 }}>{t("مسودة", "Draft")}</span>}
                <div style={{ color: "#577080", fontSize: ".92rem" }}>
                  {targetLabel(test)}
                  {test.author?.name ? ` · ${t("أضافه", "Added by")} ${test.author.name}` : ""}
                  {test.dueAt ? ` · ${t("آخر موعد", "Due")} ${new Date(test.dueAt).toLocaleDateString(ar ? "ar-AE" : "en-US")}` : ""}
                </div>
                {test.description && <p style={{ margin: "6px 0 0" }}>{test.description}</p>}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn" style={{ marginTop: 0 }} onClick={() => setOpenTest(openTest?._id === test._id ? null : test)}>
                  {openTest?._id === test._id ? <X size={16} /> : <ClipboardCheck size={16} />} {openTest?._id === test._id ? t("إغلاق الاختبار", "Close test") : t("فتح الاختبار", "Open test")}
                </button>
                <a className="btn btn-secondary" style={{ marginTop: 0, textDecoration: "none" }} href={test.formUrl} target="_blank" rel="noreferrer">
                  <ExternalLink size={16} /> {t("فتح في نافذة جديدة", "Open in new tab")}
                </a>
                {canEdit(test) && <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }} onClick={() => startEdit(test)}><Pencil size={16} /> {t("تعديل", "Edit")}</button>}
                {canEdit(test) && <button type="button" className="btn btn-secondary" style={{ marginTop: 0 }} onClick={() => remove(test)}><Trash2 size={16} /> {t("حذف", "Delete")}</button>}
              </div>
            </div>
            {openTest?._id === test._id && (
              <div style={{ marginTop: 14 }}>
                <iframe
                  title={test.title}
                  src={test.embedUrl}
                  style={{ width: "100%", height: "min(80vh, 900px)", border: "1px solid #dbe6ee", borderRadius: 12, background: "#fff" }}
                  loading="lazy"
                />
                <p style={{ color: "#577080", fontSize: ".9rem" }}>
                  {t("لو لم يظهر الاختبار هنا، افتحه من زر «فتح في نافذة جديدة».", "If the test does not appear here, use the “Open in new tab” button.")}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
