import {
  LayoutDashboard, Layers, School, Backpack, UsersRound, Presentation, Eye,
  Landmark, IdCard, BookOpen, NotebookPen, Clock, PencilRuler, Trophy,
  CalendarCheck, Bus, Calculator, CreditCard, PlugZap, BellRing, ListChecks,
  CalendarDays, HeartHandshake, FolderOpen, ScrollText, ShieldCheck, Cross,
  MessagesSquare, Warehouse, BookOpenCheck, Newspaper,
} from "lucide-react";

// Every school section has its own icon (logo) and its own colour.
// `color` is the section colour, `soft` is the light tint used behind the icon.
export const sectionThemes = {
  overview:      { Icon: LayoutDashboard, color: "#176b49", soft: "#e7f4ec" },
  stages:        { Icon: Layers,          color: "#0f766e", soft: "#ccfbf1" },
  classes:       { Icon: School,          color: "#0369a1", soft: "#e0f2fe" },
  students:      { Icon: Backpack,        color: "#2563eb", soft: "#dbeafe" },
  guardians:     { Icon: UsersRound,      color: "#db2777", soft: "#fce7f3" },
  teachers:      { Icon: Presentation,    color: "#7c3aed", soft: "#ede9fe" },
  supervisors:   { Icon: Eye,             color: "#92400e", soft: "#fef3c7" },
  admins:        { Icon: Landmark,        color: "#1e40af", soft: "#dbeafe" },
  staff:         { Icon: IdCard,          color: "#64748b", soft: "#f1f5f9" },
  subjects:      { Icon: BookOpen,        color: "#65a30d", soft: "#ecfccb" },
  assignments:   { Icon: NotebookPen,     color: "#4f46e5", soft: "#e0e7ff" },
  timetable:     { Icon: Clock,           color: "#ea580c", soft: "#ffedd5" },
  exams:         { Icon: PencilRuler,     color: "#be123c", soft: "#ffe4e6" },
  marks:         { Icon: Trophy,          color: "#ca8a04", soft: "#fef9c3" },
  attendance:    { Icon: CalendarCheck,   color: "#059669", soft: "#d1fae5" },
  transport:     { Icon: Bus,             color: "#d97706", soft: "#fef3c7" },
  finance:       { Icon: Calculator,      color: "#166534", soft: "#dcfce7" },
  payments:      { Icon: CreditCard,      color: "#0d9488", soft: "#ccfbf1" },
  sap:           { Icon: PlugZap,         color: "#334155", soft: "#e2e8f0" },
  announcements: { Icon: BellRing,        color: "#c026d3", soft: "#fae8ff" },
  tests:         { Icon: ListChecks,      color: "#5b21b6", soft: "#ede9fe" },
  calendar:      { Icon: CalendarDays,    color: "#e11d48", soft: "#ffe4e6" },
  behavior:      { Icon: HeartHandshake,  color: "#f43f5e", soft: "#ffe4e6" },
  documents:     { Icon: FolderOpen,      color: "#a16207", soft: "#fef9c3" },
  "audit-log":   { Icon: ScrollText,      color: "#78716c", soft: "#f5f5f4" },
  visitors:      { Icon: ShieldCheck,     color: "#991b1b", soft: "#fee2e2" },
  nursing:       { Icon: Cross,           color: "#dc2626", soft: "#fee2e2" },
  chat:          { Icon: MessagesSquare,  color: "#0284c7", soft: "#e0f2fe" },
  facilities:    { Icon: Warehouse,       color: "#0e7490", soft: "#cffafe" },
  registers:     { Icon: BookOpenCheck,   color: "#15803d", soft: "#dcfce7" },
  posts:         { Icon: Newspaper,       color: "#0369a1", soft: "#e0f2fe" },
};

export function sectionTheme(id) {
  return sectionThemes[id] || sectionThemes.overview;
}

// CSS custom properties so styles.css can paint each section in its colour.
export function sectionStyle(id) {
  const theme = sectionTheme(id);
  return { "--section-color": theme.color, "--section-soft": theme.soft };
}
