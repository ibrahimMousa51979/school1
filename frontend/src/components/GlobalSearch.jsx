import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import api from "../api/axiosClient.js";
import { sectionTheme } from "../utils/sectionTheme.js";

// Global search box in the navbar. Queries the role-scoped backend search
// (students, staff, guardians, announcements, tests, equipment, sections)
// and navigates to the relevant section when a result is chosen.
export default function GlobalSearch({ language, onNavigate }) {
  const ar = language === "ar";
  const t = (a, e) => (ar ? a : e);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const wrapRef = useRef(null);
  const requestRef = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setResults([]); setSearched(false); setBusy(false); return undefined; }
    setBusy(true);
    const requestId = ++requestRef.current;
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/school/search", { params: { q } });
        if (requestRef.current !== requestId) return;
        setResults(data.results || []);
        setSearched(true);
        setOpen(true);
      } catch {
        if (requestRef.current !== requestId) return;
        setResults([]);
        setSearched(true);
        setOpen(true);
      } finally {
        if (requestRef.current === requestId) setBusy(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const typeLabel = (type) => ({
    section: t("قسم", "Section"), student: t("طالب", "Student"), staff: t("موظف", "Staff"),
    guardian: t("ولي أمر", "Guardian"), announcement: t("إعلان", "Announcement"),
    test: t("اختبار", "Test"), equipment: t("معدات", "Equipment"),
    stage: t("مرحلة", "Stage"), class: t("فصل", "Class"), subject: t("مادة", "Subject"),
  }[type] || type);

  function choose(item) {
    setOpen(false);
    setQuery("");
    setResults([]);
    setSearched(false);
    onNavigate?.(item.panel);
    window.dispatchEvent(new CustomEvent("school:open-panel", { detail: item.panel }));
  }

  return (
    <div className="global-search" ref={wrapRef}>
      <Search size={17} aria-hidden="true" />
      <input type="search" value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => { if (results.length || searched) setOpen(true); }}
        placeholder={t("ابحث عن طالب، موظف، قسم...", "Search students, staff, sections...")}
        aria-label={t("بحث", "Search")} />
      {open && query.trim().length >= 2 && (
        <div className="global-search-menu" role="listbox" aria-label={t("نتائج البحث", "Search results")}>
          {busy
            ? <p className="global-search-empty">{t("جارٍ البحث...", "Searching...")}</p>
            : results.length
              ? results.map((item, index) => {
                  const { Icon } = sectionTheme(item.panel);
                  return (
                    <button key={`${item.type}-${item.panel}-${item.title}-${index}`} type="button" role="option"
                      className="global-search-item" onClick={() => choose(item)}>
                      <span className="global-search-icon"><Icon size={17} /></span>
                      <span className="global-search-text">
                        <strong>{item.title}</strong>
                        {item.subtitle && <small>{item.subtitle}</small>}
                      </span>
                      <span className="global-search-type">{typeLabel(item.type)}</span>
                    </button>
                  );
                })
              : <p className="global-search-empty">{t("لا توجد نتائج.", "No results found.")}</p>}
        </div>
      )}
    </div>
  );
}
