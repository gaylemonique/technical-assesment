import type { ReportContent } from "./schemas";

/**
 * Pure renderers that turn a report into paste-ready text.
 *
 * CONTRACT STUBS: implemented by the backend workstream.
 */

export type RenderContext = {
  clientName: string;
  contactName: string | null;
  weekStart: string;
};

/** Plain-text email body with a greeting and sign-off. */
export function toEmailText(_content: ReportContent, _context: RenderContext): string {
  throw new Error("Not implemented: toEmailText");
}

/** Slack mrkdwn: *bold* headings and • bullets. */
export function toSlackText(_content: ReportContent, _context: RenderContext): string {
  throw new Error("Not implemented: toSlackText");
}
