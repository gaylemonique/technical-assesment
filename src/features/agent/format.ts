import { appendNotes } from "@/features/reports/week-dailies";

import type { AgentQuestion } from "./schemas";

/**
 * The VA's answers as a notes block the report writer reads like any other note.
 * Unanswered questions are left out: the VA chose not to say anything about them.
 */
export function answersToNotes(questions: readonly AgentQuestion[], answers: readonly string[]) {
  const lines = questions.flatMap((item, index) => {
    const answer = answers[index]?.replace(/\s+/g, " ").trim();
    return answer ? [`- ${item.question.trim()} ${answer}`] : [];
  });
  return lines.length ? ["Follow-ups from the Friday check:", ...lines].join("\n") : "";
}

/**
 * The notes the weekly is generated from: what the VA already wrote, then the
 * week's dailies (unless they're already in), then the answers.
 */
export function composeWeekNotes(
  current: string,
  dailiesNotes: string,
  questions: readonly AgentQuestion[],
  answers: readonly string[],
): string {
  const dailies = dailiesNotes.trim();
  const withDailies =
    dailies && !current.includes(dailies) ? appendNotes(current, dailies) : current;
  const answered = answersToNotes(questions, answers);
  return answered ? appendNotes(withDailies, answered) : withDailies;
}
