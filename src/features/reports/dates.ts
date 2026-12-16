/**
 * Date helpers for week pickers and labels. Week starts are plain ISO dates
 * (YYYY-MM-DD) with no time zone, so they're parsed as local calendar dates.
 */

const pad = (value: number) => String(value).padStart(2, "0");

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIsoDate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** The Monday of the week containing `date`, as YYYY-MM-DD. */
export function mondayOf(date: Date): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - daysSinceMonday);
  return toIsoDate(local);
}

/** Shifts a YYYY-MM-DD date by whole weeks (negative goes back). */
export function addWeeks(iso: string, weeks: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + weeks * 7);
  return toIsoDate(date);
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const fullFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Dec 14 – 18, 2026": Monday to Friday of the reported week. */
export function formatWeekRange(weekStart: string): string {
  const monday = parseIsoDate(weekStart);
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);
  if (monday.getMonth() === friday.getMonth()) {
    return `${dayFormat.format(monday)} – ${friday.getDate()}, ${friday.getFullYear()}`;
  }
  if (monday.getFullYear() === friday.getFullYear()) {
    return `${dayFormat.format(monday)} – ${dayFormat.format(friday)}, ${friday.getFullYear()}`;
  }
  return `${fullFormat.format(monday)} – ${fullFormat.format(friday)}`;
}

/** "Dec 16, 2026" from an ISO timestamp. */
export function formatDate(timestamp: string): string {
  return fullFormat.format(new Date(timestamp));
}

/** "14s", "1m 5s". Rounds to whole seconds, minimum 1s. */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `${minutes}m` : `${minutes}m ${seconds}s`;
}
