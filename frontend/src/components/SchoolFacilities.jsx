import { useCallback, useEffect, useState } from "react";
import { Dumbbell, FlaskConical, Atom, Music, Package, Plus, Pencil, Trash2, Sparkles } from "lucide-react";
import api from "../api/axiosClient.js";

const categories = [
  { id: "sports", ar: "الرياضة والملعب", en: "Sports & field", Icon: Dumbbell, color: "#15803d", soft: "#dcfce7",
    examples: ["كرة قدم", "كرة سلة", "كرة طائرة", "أقماع تدريب", "حواجز جري", "ساعة إيقاف", "حبل قفز", "مرمى", "شبكة", "Football", "Basketball", "Hurdles", "Stopwatch"] },
  { id: "lab_chemistry", ar: "معمل الكيمياء", en: "Chemistry lab", Icon: FlaskConical, color: "#7c3aed", soft: "#ede9fe",
    examples: ["أنابيب اختبار", "كؤوس زجاجية", "موقد بنزن", "نظارات أمان", "قفازات", "ميزان حساس", "Test tubes", "Beakers", "Bunsen burner"] },
  { id: "lab_physics", ar: "معمل الفيزياء", en: "Physics lab", Icon: Atom, color: "#0369a1", soft: "#e0f2fe",
    examples: ["ميكروسكوب", "أطقم دوائر كهربائية", "بندول", "أثقال", "عدسات", "مغناطيس", "Microscope", "Circuit kits", "Pendulum"] },
  { id: "music", ar: "الموسيقى", en: "Music", Icon: Music, color: "#db2777", soft: "#fce7f3",
    examples: ["بيانو", "أورغ", "جيتار", "عود", "طبول", "آلات إيقاع", "كمان", "Piano", "Guitar", "Drums"] },
  { id: "other", ar: "أخرى", en: "Other", Icon: Package, color: "#64748b", soft: "#f1f5f9", examples: [] },
];
const conditions = [
  ["excellent", "ممتازة", "Excellent"], ["good", "جيدة", "Good"],
  ["needs_maintenance", "تحتاج صيانة", "Needs maintenance"], ["damaged", "تالفة", "Damaged"],
  ["out_of_service", "خارج الخدمة", "Out of service"],
];
const emptyForm = { name: "", category: "sports", quantity: 1, condition: "good", location: "", responsible: "", notes: "" };

export default function SchoolFacilities({ currentUser }) {
  const ar = String(localStorage.getItem("school_lang") || "ar").toLowerCase().startsWith("ar");
  const t = (a, e) => (ar ? a : e);
  const role = String(currentUser?.role || "").toLowerCase();
  const canManage = ["admin", "school_admin", "vice_principal", "teacher", "supervisor", "floor_supervisor"].includes(role);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/school/facilities");
      setItems(data.items || []);
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر تحميل المرافق والمعدات.", "Unable to load facilities and equipment."));
    } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { void Promise.resolve().then(refresh); }, [refresh]);

  const setValue = (name, value) => setForm((c) => ({ ...c, [name]: value }));
  const categoryOf = (id) => categories.find((c) => c.id === id) || categories[4];
  const conditionLabel = (id) => { const c = conditions.find(([v]) => v === id); return c ? t(c[1], c[2]) : id; };
  const visible = filter === "all" ? items : items.filter((i) => i.category === filter);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { ...form, quantity: Number(form.quantity || 0) };
      if (editingId) await api.patch(`/school/facilities/${editingId}`, payload);
      else await api.post("/school/facilities", payload);
      setForm(emptyForm); setEditingId("");
      setNotice(t("تم الحفظ بنجاح.", "Saved successfully."));
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّر حفظ الصنف.", "Unable to save item."));
    } finally { setBusy(false); }
  }
  async function remove(item) {
    if (!window.confirm(t(`حذف «${item.name}»؟`, `Delete "${item.name}"?`))) return;
    setError(""); setNotice("");
    try { await api.delete(`/school/facilities/${item._id}`); await refresh(); }
    catch (err) { setError(err.response?.data?.message || t("تعذّر الحذف.", "Unable to delete.")); }
  }
  async function seedExamples() {
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.post("/school/facilities/seed-examples");
      setNotice(data.added ? t(`تمت إضافة ${data.added} صنفًا كمثال، عدّل الكميات بما يناسب مدرستك.`, `Added ${data.added} example item(s); edit quantities to match your school.`)
        : t("الأمثلة موجودة بالفعل.", "Examples already exist."));
      await refresh();
    } catch (err) {
      setError(err.response?.data?.message || t("تعذّرت إضافة الأمثلة.", "Unable to add examples."));
    } finally { setBusy(false); }
  }

  const inputStyle = { width: "100%", padding: 9, border: "1px solid #cbd5e1", borderRadius: 6 };
  return <div>
    <p>{t("سجّل معدات الملعب وحصص الرياضة، وأدوات معامل الكيمياء والفيزياء، والآلات الموسيقية: الصنف والكمية والحالة والمكان والمسؤول عنه.",
      "Record sports field and PE equipment, chemistry and physics lab equipment, and music instruments: item, quantity, condition, location, and responsible person.")}</p>
    {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
    {notice && <p role="status" style={{ color: "#15803d" }}>{notice}</p>}

    <div className="stat-grid">
      {categories.map(({ id, ar: arLabel, en, Icon, color, soft }) => {
        const list = items.filter((i) => i.category === id);
        return <button key={id} type="button" className="stat-card" onClick={() => setFilter(filter === id ? "all" : id)}
          style={{ "--section-color": color, "--section-soft": soft, cursor: "pointer", textAlign: "start", outline: filter === id ? `2px solid ${color}` : "none" }}>
          <span className="stat-icon"><Icon size={20} /></span>
          <small>{t(arLabel, en)}</small>
          <div className="stat-value">{list.reduce((s, i) => s + i.quantity, 0)}</div>
          <small>{list.length} {t("صنف", "items")}</small>
        </button>;
      })}
    </div>
    {filter !== "all" && <p><button type="button" className="btn" onClick={() => setFilter("all")}>{t("عرض الكل", "Show all")}</button></p>}

    {canManage && <>
      <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, alignItems: "end", marginBlock: 14 }}>
        <label className="field-label">{t("اسم الصنف", "Item name")}
          <input style={inputStyle} list="facility-examples" required value={form.name} onChange={(e) => setValue("name", e.target.value)}
            placeholder={t("مثال: كرة قدم / أنابيب اختبار / بيانو", "e.g. Football / Test tubes / Piano")} />
          <datalist id="facility-examples">{categoryOf(form.category).examples.map((x) => <option key={x} value={x} />)}</datalist>
        </label>
        <label className="field-label">{t("الفئة", "Category")}
          <select style={inputStyle} value={form.category} onChange={(e) => setValue("category", e.target.value)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{t(c.ar, c.en)}</option>)}
          </select>
        </label>
        <label className="field-label">{t("الكمية", "Quantity")}
          <input style={inputStyle} type="number" min="0" required value={form.quantity} onChange={(e) => setValue("quantity", e.target.value)} />
        </label>
        <label className="field-label">{t("الحالة", "Condition")}
          <select style={inputStyle} value={form.condition} onChange={(e) => setValue("condition", e.target.value)}>
            {conditions.map(([v, a, e]) => <option key={v} value={v}>{t(a, e)}</option>)}
          </select>
        </label>
        <label className="field-label">{t("المكان", "Location")}
          <input style={inputStyle} value={form.location} onChange={(e) => setValue("location", e.target.value)}
            placeholder={t("الملعب / معمل الكيمياء / غرفة الموسيقى", "Field / Chemistry lab / Music room")} />
        </label>
        <label className="field-label">{t("المسؤول عنه", "Responsible person")}
          <input style={inputStyle} value={form.responsible} onChange={(e) => setValue("responsible", e.target.value)}
            placeholder={t("معلم الرياضة / معلم الكيمياء", "PE teacher / Chemistry teacher")} />
        </label>
        <label className="field-label">{t("ملاحظات", "Notes")}
          <input style={inputStyle} value={form.notes} onChange={(e) => setValue("notes", e.target.value)} />
        </label>
        <button disabled={busy} className="btn" style={{ marginTop: 0 }}>
          {editingId ? <Pencil size={16} /> : <Plus size={16} />} {busy ? t("جارٍ الحفظ...", "Saving...") : editingId ? t("حفظ التعديل", "Save changes") : t("إضافة صنف", "Add item")}
        </button>
        {editingId && <button type="button" className="btn" style={{ marginTop: 0 }} onClick={() => { setEditingId(""); setForm(emptyForm); }}>{t("إلغاء التعديل", "Cancel edit")}</button>}
      </form>
      {!items.length && !loading && <p><button type="button" className="btn" disabled={busy} onClick={seedExamples}>
        <Sparkles size={16} /> {t("إضافة أصناف جاهزة كمثال (رياضة ومعامل وموسيقى)", "Add ready example items (sports, labs, music)")}</button></p>}
    </>}

    {loading ? <p>{t("جارٍ التحميل...", "Loading...")}</p> : !visible.length
      ? <p>{t("لا توجد أصناف مسجلة بعد.", "No items recorded yet.")}</p>
      : <div className="records-wrap"><table className="records-table">
          <thead><tr>
            <th>{t("الصنف", "Item")}</th><th>{t("الفئة", "Category")}</th><th>{t("الكمية", "Qty")}</th>
            <th>{t("الحالة", "Condition")}</th><th>{t("المكان", "Location")}</th><th>{t("المسؤول", "Responsible")}</th>
            <th>{t("ملاحظات", "Notes")}</th>{canManage && <th>{t("إجراء", "Action")}</th>}
          </tr></thead>
          <tbody>{visible.map((item) => {
            const cat = categoryOf(item.category); const { Icon } = cat;
            return <tr key={item._id}>
              <td>{item.name}</td>
              <td><span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: cat.color, fontWeight: 700 }}><Icon size={16} />{t(cat.ar, cat.en)}</span></td>
              <td>{item.quantity}</td>
              <td>{conditionLabel(item.condition)}</td>
              <td>{item.location || "—"}</td>
              <td>{item.responsible || "—"}</td>
              <td>{item.notes || "—"}</td>
              {canManage && <td style={{ whiteSpace: "nowrap" }}>
                <button type="button" onClick={() => { setEditingId(item._id); setForm({ name: item.name, category: item.category, quantity: item.quantity, condition: item.condition, location: item.location || "", responsible: item.responsible || "", notes: item.notes || "" }); }}>{t("تعديل", "Edit")}</button>{" "}
                <button type="button" onClick={() => remove(item)} aria-label={t("حذف", "Delete")}><Trash2 size={15} /></button>
              </td>}
            </tr>;
          })}</tbody>
        </table></div>}
  </div>;
}
