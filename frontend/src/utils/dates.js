import { useEffect, useState } from "react";

// Local (device timezone) YYYY-MM-DD for <input type="date"> defaults.
// toISOString() is UTC and shows yesterday in the early morning in Dubai.
export function todayLocal(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// School year runs September to August: 2026-09 -> "2026-2027".
export function academicYearFor(date = new Date()) {
  const year = date.getFullYear();
  return date.getMonth() >= 8 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

// Current term (3-term year): Sep-Dec = 1, Jan-Mar = 2, Apr-Aug = 3.
export function currentTermLabel(date = new Date()) {
  const month = date.getMonth();
  return month >= 8 ? "Term 1" : month <= 2 ? "Term 2" : "Term 3";
}

// Today's date that rolls over automatically at midnight while the page
// stays open.
export function useToday() {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    let timer;
    const schedule = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
      timer = setTimeout(() => { setToday(new Date()); schedule(); }, midnight - now);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);
  return today;
}
