import type { ReportContent } from "./schemas";

/**
 * Pure renderers that turn a report into paste-ready text. Imported by client
 * components, so no server-only imports here.
 */

export type RenderContext = {
  clientName: string;
  contactName: string | null;
  weekStart: string;
};

type Blocker = ReportContent["blockers"][number];
type Section = { heading: string; items: string[] };

function sections(content: ReportContent, blockerLine: (b: Blocker) => string): Section[] {
  return [
    { heading: "Completed this week", items: content.accomplishments },
    { heading: "In progress", items: content.inProgress },
    { heading: "Blockers", items: content.blockers.map(blockerLine) },
    { heading: "Next week", items: content.nextWeek },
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

  for (const section of sections(content, (b) =>
    hasAsk(b) ? `${b.issue} (Ask: ${b.ask.trim()})` : b.issue,
  )) {
    blocks.push([`${section.heading}:`, ...section.items.map((item) => `- ${item}`)].join("\n"));
  }

  if (content.hoursWorked !== null) {
    blocks.push(`Hours worked: ${formatHours(content.hoursWorked)}`);
  }

  blocks.push("Best regards,");
  return blocks.join("\n\n");
}

/** Slack mrkdwn: *bold* headings and • bullets. */
export function toSlackText(content: ReportContent, _context: RenderContext): string {
  const blocks: string[] = [`*${content.subject.trim()}*\n${content.summary.trim()}`];

  for (const section of sections(content, (b) =>
    hasAsk(b) ? `${b.issue} — *Ask:* ${b.ask.trim()}` : b.issue,
  )) {
    blocks.push([`*${section.heading}*`, ...section.items.map((item) => `• ${item}`)].join("\n"));
  }

  if (content.hoursWorked !== null) {
    blocks.push(`*Hours worked:* ${formatHours(content.hoursWorked)}`);
  }

  return blocks.join("\n\n");
}
