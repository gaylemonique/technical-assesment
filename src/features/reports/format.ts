import { kindWording } from "./kinds";
import type { ReportContent, ReportKind } from "./schemas";

/**
 * Pure renderers that turn a report into paste-ready text. Imported by client
 * components, so no server-only imports here.
 */

export type RenderContext = {
  clientName: string;
  contactName: string | null;
  /** Section names follow the report's span: "Completed today" / "Tomorrow" for a daily. */
  kind: ReportKind;
  /** The VA's own name and sign-off, from Settings; both optional. */
  sender?: { name: string | null; signOff: string | null };
};

const DEFAULT_EMAIL_SIGN_OFF = "Best regards";

/**
 * The closing: sign-off (with a comma unless it already ends in punctuation),
 * then the sender's name on its own line. `fallback` is used when no sign-off
 * is set; with neither a sign-off nor a name, there's no closing at all.
 */
export function closingLines(context: RenderContext, fallback: string | null): string[] {
  const name = context.sender?.name?.trim();
  const signOff = context.sender?.signOff?.trim() || fallback;
  const lines: string[] = [];
  if (signOff) lines.push(/[,.!?]$/.test(signOff) ? signOff : `${signOff},`);
  if (name) lines.push(name);
  return lines;
}

type Blocker = ReportContent["blockers"][number];
type Section = { heading: string; items: string[] };

function sections(
  content: ReportContent,
  kind: ReportKind,
  blockerLine: (b: Blocker) => string,
): Section[] {
  const wording = kindWording(kind);
  return [
    { heading: wording.done, items: content.accomplishments },
    { heading: "In progress", items: content.inProgress },
    { heading: "Blockers", items: content.blockers.map(blockerLine) },
    { heading: wording.next, items: content.nextWeek },
  ].filter((section) => section.items.length > 0);
}

/** 7.5 → "7.5 hours", 1 → "1 hour". */
export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  return `${rounded} ${rounded === 1 ? "hour" : "hours"}`;
}

function hasAsk(blocker: Blocker): blocker is Blocker & { ask: string } {
  return Boolean(blocker.ask?.trim());
}

/** Plain-text email body with a greeting and sign-off. */
export function toEmailText(content: ReportContent, context: RenderContext): string {
  const greetingName = context.contactName?.trim();
  const blocks: string[] = [
    greetingName ? `Hi ${greetingName},` : "Hi there,",
    content.summary.trim(),
  ];

  for (const section of sections(content, context.kind, (b) =>
    hasAsk(b) ? `${b.issue} (Ask: ${b.ask.trim()})` : b.issue,
  )) {
    blocks.push([`${section.heading}:`, ...section.items.map((item) => `- ${item}`)].join("\n"));
  }

  if (content.hoursWorked !== null) {
    blocks.push(`Hours worked: ${formatHours(content.hoursWorked)}`);
  }

  blocks.push(closingLines(context, DEFAULT_EMAIL_SIGN_OFF).join("\n"));
  return blocks.join("\n\n");
}

/** Slack mrkdwn: *bold* headings and • bullets. */
export function toSlackText(content: ReportContent, context: RenderContext): string {
  const blocks: string[] = [`*${content.subject.trim()}*\n${content.summary.trim()}`];

  for (const section of sections(content, context.kind, (b) =>
    hasAsk(b) ? `${b.issue} — *Ask:* ${b.ask.trim()}` : b.issue,
  )) {
    blocks.push([`*${section.heading}*`, ...section.items.map((item) => `• ${item}`)].join("\n"));
  }

  if (content.hoursWorked !== null) {
    blocks.push(`*Hours worked:* ${formatHours(content.hoursWorked)}`);
  }

  // Slack has no default sign-off; it closes only once the user sets one.
  const closing = closingLines(context, null);
  if (closing.length > 0) blocks.push(closing.join("\n"));

  return blocks.join("\n\n");
}
