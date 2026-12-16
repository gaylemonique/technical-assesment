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

/** Shifts a YYYY-MM-DD date by whole days (negative goes back). */
export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

function isWeekend(iso: string): boolean {
  const day = parseIsoDate(iso).getDay();
  return day === 0 || day === 6;
}

/** The nearest weekday in `direction` (±1), skipping Saturday and Sunday. */
export function stepWorkday(iso: string, direction: 1 | -1): string {
  let next = addDays(iso, direction);
  while (isWeekend(next)) next = addDays(next, direction);
  return next;
}

/** Today on a weekday, otherwise the Friday before: the last day work was reported for. */
export function latestWorkday(today: Date): string {
  const iso = toIsoDate(today);
  return isWeekend(iso) ? stepWorkday(iso, -1) : iso;
}

/**
 * The stored span of a report: a weekly covers its Monday; a daily covers its
 * day and belongs to that day's week.
 */
export function reportPeriod(
  kind: "weekly" | "daily",
  date: string,
): { weekStart: string; reportDate: string } {
  const weekStart = mondayOf(parseIsoDate(date));
  return { weekStart, reportDate: kind === "weekly" ? weekStart : date };
}

const weekdayFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** "Tue, Dec 15, 2026" from a YYYY-MM-DD date. */
export function formatDay(iso: string): string {
  return weekdayFormat.format(parseIsoDate(iso));
}

/** The span a report covers, for headings and lists. */
export function formatReportPeriod(report: {
  kind: "weekly" | "daily";
  weekStart: string;
  reportDate: string;
}): string {
  return report.kind === "daily" ? formatDay(report.reportDate) : formatWeekRange(report.weekStart);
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
