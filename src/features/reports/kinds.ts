import { REPORT_KINDS, type ReportKind } from "./schemas";

export const KIND_LABELS: Record<ReportKind, string> = {
  weekly: "Weekly",
  daily: "Daily",
};

export const KIND_OPTIONS = REPORT_KINDS.map((value) => ({ value, label: KIND_LABELS[value] }));

/** Section names that change with the report's span. Pure. */
export function kindWording(kind: ReportKind) {
  return kind === "daily"
    ? { done: "Completed today", next: "Tomorrow", period: "today" }
    : { done: "Completed this week", next: "Next week", period: "this week" };
}
