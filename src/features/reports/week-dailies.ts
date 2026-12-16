import { formatDay } from "./dates";
import { formatHours } from "./format";
import type { ReportContent } from "./schemas";

/** A day's end-of-day update as sent (its final content). */
export type DailyUpdate = { reportDate: string; content: ReportContent };

function section(title: string, items: string[]): string[] {
  return items.length ? [`${title}:`, ...items.map((item) => `- ${item}`)] : [];
}

/**
 * The week's daily updates as plain notes, one block per day, oldest first.
 * The weekly report is generated from these like any pasted notes, so the
 * user sees (and can edit) exactly what the AI reads.
 */
export function dailiesToNotes(dailies: DailyUpdate[]): string {
  return [...dailies]
    .sort((a, b) => a.reportDate.localeCompare(b.reportDate))
    .map(({ reportDate, content }) =>
      [
        formatDay(reportDate),
        ...section("Done", content.accomplishments),
        ...section("In progress", content.inProgress),
        ...section(
          "Blockers",
          content.blockers.map(({ issue, ask }) => (ask ? `${issue} (asked: ${ask})` : issue)),
        ),
        ...section("Planned next", content.nextWeek),
        ...(content.hoursWorked === null ? [] : [`Hours: ${formatHours(content.hoursWorked)}`]),
      ].join("\n"),
    )
    .join("\n\n");
}

/** Adds the dailies after anything the user already typed, instead of replacing it. */
export function appendNotes(existing: string, added: string): string {
  const current = existing.trimEnd();
  return current ? `${current}\n\n${added}` : added;
}
