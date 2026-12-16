import type { ReportContent } from "./schemas";

const CONTENT_FIELDS = [
  "subject",
  "summary",
  "accomplishments",
  "inProgress",
  "blockers",
  "nextWeek",
  "hoursWorked",
] as const satisfies readonly (keyof ReportContent)[];

/** Top-level fields whose values differ. Pure; no I/O. */
export function changedFields(
  before: ReportContent,
  after: ReportContent,
): (keyof ReportContent)[] {
  return CONTENT_FIELDS.filter(
    (field) => JSON.stringify(before[field]) !== JSON.stringify(after[field]),
  );
}

export function isContentEdited(generated: ReportContent, final: ReportContent): boolean {
  return changedFields(generated, final).length > 0;
}

const FIELD_LABELS: Record<keyof ReportContent, string> = {
  subject: "Subject",
  summary: "Summary",
  accomplishments: "Accomplishments",
  inProgress: "In progress",
  blockers: "Blockers",
  nextWeek: "Next week",
  hoursWorked: "Hours worked",
};

/** One field the user changed, both sides as plain text. */
export type FieldEdit = { field: string; before: string; after: string };

function fieldText<K extends keyof ReportContent>(field: K, content: ReportContent): string {
  const value = content[field];
  if (field === "blockers") {
    const blockers = value as ReportContent["blockers"];
    if (blockers.length === 0) return "(none)";
    return blockers
      .map((blocker) => `- ${blocker.issue}${blocker.ask ? ` (ask: ${blocker.ask})` : ""}`)
      .join("\n");
  }
  if (Array.isArray(value))
    return value.length === 0 ? "(none)" : value.map((item) => `- ${item}`).join("\n");
  if (value === null) return "(none)";
  return String(value);
}

/** What the user changed between the AI draft and what they sent. Pure. */
export function describeEdits(generated: ReportContent, final: ReportContent): FieldEdit[] {
  return changedFields(generated, final).map((field) => ({
    field: FIELD_LABELS[field],
    before: fieldText(field, generated),
    after: fieldText(field, final),
  }));
}
