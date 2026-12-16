import type { ReportContent } from "./schemas";

const CONTENT_FIELDS = [
  "subject",
  "summary",
  "accomplishments",
  "inProgress",
  "blockers",
  "nextWeek",
  "hoursWorked",
  "followUps",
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
