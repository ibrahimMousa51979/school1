import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Search } from "lucide-react";
import { languageOptions } from "../utils/i18n.js";

// Language selector with a search box inside the dropdown: filter the
// world-language list by native name, English name, or language code.
export default function LanguageSelect({ language, onChange, label }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  const searchRef = useRef(null);
  const current = languageOptions.find((item) => item.code === language) || languageOptions[0];
  const ar = language === "ar";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return languageOptions;
    return languageOptions.filter((item) =>
      item.native.toLowerCase().includes(q) ||
      item.english.toLowerCase().includes(q) ||
      item.code.toLowerCase().startsWith(q));
  }, [query]);

  useEffect(() => {
    if (!open) return undefined;
    searchRef.current?.focus();
    const close = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <span className="language-select" ref={wrapRef}>
      <span className="language-select-label">{label}</span>
      <button type="button" className="language-select-button" onClick={() => { setOpen((v) => !v); setQuery(""); }}
        aria-haspopup="listbox" aria-expanded={open} aria-label={label}>
        <Globe size={16} />
        <span>{current.native}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <span className="language-menu" role="listbox" aria-label={label}>
          <span className="language-search">
            <Search size={15} />
            <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder={ar ? "ابحث عن لغة..." : "Search languages..."}
              aria-label={ar ? "ابحث عن لغة" : "Search languages"} />
          </span>
          <span className="language-list">
            {filtered.length ? filtered.map((item) => (
              <button key={item.code} type="button" role="option" aria-selected={item.code === language}
                className={item.code === language ? "language-option active" : "language-option"}
                onClick={() => { onChange(item.code); setOpen(false); setQuery(""); }}>
                <span className="language-native" dir={item.rtl ? "rtl" : "ltr"}>{item.native}</span>
                <small>{item.english}</small>
                {item.code === language && <Check size={15} />}
              </button>
            )) : <span className="language-empty">{ar ? "لا توجد لغة مطابقة." : "No matching language."}</span>}
          </span>
        </span>
      )}
    </span>
  );
}
