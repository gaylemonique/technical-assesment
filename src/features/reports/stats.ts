import { isContentEdited } from "./diff";
import type { ReportContent, UsageStats } from "./schemas";

export type ReportStatsRow = {
  generationMs: number;
  copiedAt: string | null;
  generatedContent: ReportContent;
  finalContent: ReportContent;
};

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

/**
 * Pure aggregation behind the Insights page. "Unedited" compares the report's
 * current final_content with the untouched AI output.
 */
export function computeUsageStats(
  rows: ReportStatsRow[],
  counts: { reportsGenerated: number; regenerations: number },
): UsageStats {
  const copied = rows.filter((row) => row.copiedAt !== null);
  const copiedUnedited = copied.filter(
    (row) => !isContentEdited(row.generatedContent, row.finalContent),
  );

  return {
    reportsGenerated: counts.reportsGenerated,
    reportsCopied: copied.length,
    regenerations: counts.regenerations,
    medianGenerationMs: median(rows.map((row) => row.generationMs)),
    copiedUneditedRate: copied.length === 0 ? null : copiedUnedited.length / copied.length,
  };
}
