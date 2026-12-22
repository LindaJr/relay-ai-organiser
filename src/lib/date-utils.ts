/**
 * Date helpers that avoid UTC/local timezone off-by-one bugs by working with
 * plain YYYY-MM-DD calendar strings.
 */

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, "0");
  const nd = String(dt.getDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

export function daysFromToday(dateISO: string | null, todayISO = getTodayISO()): number | null {
  if (!dateISO || !/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return null;
  const [ty, tm, td] = todayISO.split("-").map(Number);
  const [dy, dm, dd] = dateISO.split("-").map(Number);
  const todayMs = Date.UTC(ty, tm - 1, td);
  const targetMs = Date.UTC(dy, dm - 1, dd);
  return Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function isOverdue(dueDate: string | null, done: boolean, todayISO = getTodayISO()): boolean {
  if (done || !dueDate) return false;
  const diff = daysFromToday(dueDate, todayISO);
  return diff !== null && diff < 0;
}

export function isDueSoon(dueDate: string | null, done: boolean, todayISO = getTodayISO()): boolean {
  if (done || !dueDate) return false;
  const diff = daysFromToday(dueDate, todayISO);
  return diff !== null && diff >= 0 && diff <= 7;
}

export function formatDueDate(dueDate: string | null, todayISO = getTodayISO()): string {
  if (!dueDate) return "No due date";
  const diff = daysFromToday(dueDate, todayISO);
  if (diff === null) return dueDate;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < -1) return `${Math.abs(diff)}d overdue`;

  const [y, m, d] = dueDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const label = dt.toLocaleDateString("en-ZA", { day: "numeric", month: "short" });
  if (diff <= 7) return `${label} (in ${diff}d)`;
  return label;
}

export function formatDateShort(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;
  return dt.toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function isValidISODate(value: string | null | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}
