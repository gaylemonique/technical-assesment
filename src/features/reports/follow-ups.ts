import { FOLLOW_UPS_MAX, type FollowUp, type FollowUpStatus, type ReportContent } from "./schemas";

/**
 * What the client was told to expect, taken from the report they actually
 * received (final_content, not the AI draft): next week's plan, unfinished work
 * and open blockers. Deduplicated case-insensitively, in that order. Pure.
 */
export function commitmentsFrom(content: ReportContent): string[] {
  const candidates = [
    ...content.nextWeek,
    ...content.inProgress,
    ...content.blockers.map((blocker) => blocker.issue),
  ];
  const seen = new Set<string>();
  const commitments: string[] = [];
  for (const candidate of candidates) {
    const item = candidate.trim();
    const key = item.toLowerCase();
    if (!item || seen.has(key)) continue;
    seen.add(key);
    commitments.push(item);
  }
  return commitments.slice(0, FOLLOW_UPS_MAX);
}

export type FollowUpCounts = Record<FollowUpStatus, number> & { total: number };

export function countFollowUps(followUps: readonly FollowUp[]): FollowUpCounts {
  const counts: FollowUpCounts = { done: 0, in_progress: 0, not_mentioned: 0, total: 0 };
  for (const followUp of followUps) {
    counts[followUp.status] += 1;
    counts.total += 1;
  }
  return counts;
}

/** Not-mentioned items first: they are the ones that need the VA's attention. */
export function sortFollowUps(followUps: readonly FollowUp[]): FollowUp[] {
  const order: Record<FollowUpStatus, number> = { not_mentioned: 0, in_progress: 1, done: 2 };
  return [...followUps].sort((a, b) => order[a.status] - order[b.status]);
}

/** Whether a list already holds this item, ignoring case and surrounding space. */
export function listHas(items: readonly string[], item: string): boolean {
  const key = item.trim().toLowerCase();
  return items.some((existing) => existing.trim().toLowerCase() === key);
}
