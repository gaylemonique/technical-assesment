import { reportContentSchema, type FollowUpStatus, type ReportContent } from "./schemas";

/**
 * The editor works on a looser "draft" shape than ReportContent: list items
 * carry stable ids (so React keys survive removals), and empty rows or an
 * empty hours box are allowed while typing. `fromDraft` turns it back into
 * the strict content shape.
 */

export type DraftItem = { id: string; text: string };
export type DraftBlocker = { id: string; issue: string; ask: string };
export type DraftFollowUp = {
  id: string;
  commitment: string;
  status: FollowUpStatus;
  note: string;
};

export type ReportDraft = {
  subject: string;
  summary: string;
  accomplishments: DraftItem[];
  inProgress: DraftItem[];
  nextWeek: DraftItem[];
  blockers: DraftBlocker[];
  followUps: DraftFollowUp[];
  /** Raw text of the hours input; "" means not reported. */
  hours: string;
};

export type DraftListKey = "accomplishments" | "inProgress" | "nextWeek";

let sequence = 0;
export function newDraftId(): string {
  sequence += 1;
  return `draft-${sequence}`;
}

export function toDraft(content: ReportContent): ReportDraft {
  const items = (list: string[]) => list.map((text) => ({ id: newDraftId(), text }));
  return {
    subject: content.subject,
    summary: content.summary,
    accomplishments: items(content.accomplishments),
    inProgress: items(content.inProgress),
    nextWeek: items(content.nextWeek),
    blockers: content.blockers.map((blocker) => ({
      id: newDraftId(),
      issue: blocker.issue,
      ask: blocker.ask ?? "",
    })),
    followUps: content.followUps.map((item) => ({
      id: newDraftId(),
      commitment: item.commitment,
      status: item.status,
      note: item.note ?? "",
    })),
    hours: content.hoursWorked === null ? "" : String(content.hoursWorked),
  };
}

/** Trims text and drops empty rows, so half-typed list items never get saved. */
export function fromDraft(draft: ReportDraft): ReportContent {
  const items = (list: DraftItem[]) =>
    list.map((item) => item.text.trim()).filter((text) => text.length > 0);
  const hours = draft.hours.trim();
  return {
    subject: draft.subject.trim(),
    summary: draft.summary.trim(),
    accomplishments: items(draft.accomplishments),
    inProgress: items(draft.inProgress),
    nextWeek: items(draft.nextWeek),
    blockers: draft.blockers
      .map((blocker) => ({ issue: blocker.issue.trim(), ask: blocker.ask.trim() || null }))
      .filter((blocker) => blocker.issue.length > 0),
    hoursWorked: hours === "" ? null : Number(hours),
    followUps: draft.followUps
      .map((item) => ({
        commitment: item.commitment.trim(),
        status: item.status,
        note: item.note.trim() || null,
      }))
      .filter((item) => item.commitment.length > 0),
  };
}

export type DraftValidation =
  { ok: true; content: ReportContent } | { ok: false; content: ReportContent; problems: string[] };

const FIELD_LABELS: Record<string, string> = {
  subject: "Subject",
  summary: "Summary",
  accomplishments: "Accomplishments",
  inProgress: "In progress",
  nextWeek: "Next week",
  blockers: "Blockers",
  hoursWorked: "Hours",
  followUps: "Follow-ups",
};

export function validateDraft(draft: ReportDraft): DraftValidation {
  const content = fromDraft(draft);
  const parsed = reportContentSchema.safeParse(content);
  if (parsed.success) return { ok: true, content: parsed.data };

  const problems = new Set<string>();
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? "");
    problems.add(describeProblem(field, issue.code));
  }
  return { ok: false, content, problems: [...problems] };
}

function describeProblem(field: string, code: string): string {
  const label = FIELD_LABELS[field] ?? "Report";
  if (field === "hoursWorked") return "Hours must be a number between 0 and 168.";
  if (code === "too_small") return `${label} can't be empty.`;
  if (code === "too_big") return `${label} is too long.`;
  return `${label} needs a fix.`;
}

export function sameContent(a: ReportContent, b: ReportContent): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
