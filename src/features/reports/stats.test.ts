import { describe, expect, it } from "vitest";

import { changedFields, isContentEdited } from "./diff";
import { makeContent } from "./fixtures.test-utils";
import { computeUsageStats, median, type ReportStatsRow } from "./stats";

describe("changedFields", () => {
  it("lists only the fields that differ", () => {
    const before = makeContent();
    const after = makeContent({ summary: "New summary", hoursWorked: null });
    expect(changedFields(before, after)).toEqual(["summary", "hoursWorked"]);
    expect(isContentEdited(before, makeContent())).toBe(false);
  });
});

describe("median", () => {
  it("handles empty, odd and even inputs", () => {
    expect(median([])).toBeNull();
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(3); // (2 + 3) / 2 = 2.5, rounded
  });
});

describe("computeUsageStats", () => {
  const row = (overrides: Partial<ReportStatsRow> = {}): ReportStatsRow => ({
    generationMs: 1000,
    copiedAt: null,
    generatedContent: makeContent(),
    finalContent: makeContent(),
    ...overrides,
  });

  it("returns nulls when there is nothing to measure", () => {
    expect(computeUsageStats([], { reportsGenerated: 0, regenerations: 0 })).toEqual({
      reportsGenerated: 0,
      reportsCopied: 0,
      regenerations: 0,
      medianGenerationMs: null,
      copiedUneditedRate: null,
    });
  });

  it("counts copied reports and the share copied without edits", () => {
    const stats = computeUsageStats(
      [
        row({ generationMs: 3000, copiedAt: "2026-12-16T10:00:00Z" }),
        row({
          generationMs: 1000,
          copiedAt: "2026-12-16T11:00:00Z",
          finalContent: makeContent({ summary: "Edited" }),
        }),
        row({ generationMs: 2000 }),
      ],
      { reportsGenerated: 3, regenerations: 2 },
    );
    expect(stats).toEqual({
      reportsGenerated: 3,
      reportsCopied: 2,
      regenerations: 2,
      medianGenerationMs: 2000,
      copiedUneditedRate: 0.5,
    });
  });
});
