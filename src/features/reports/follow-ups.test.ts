import { describe, expect, it } from "vitest";

import { makeContent } from "./fixtures.test-utils";
import { commitmentsFrom, countFollowUps, listHas, sortFollowUps } from "./follow-ups";
import type { FollowUp } from "./schemas";

const followUp = (item: string, status: FollowUp["status"]): FollowUp => ({
  item,
  status,
  evidence: null,
});

describe("commitmentsFrom", () => {
  it("takes next week, in progress, then blocker issues", () => {
    expect(commitmentsFrom(makeContent())).toEqual([
      "Send the launch email",
      "Drafting the launch email",
      "No access to Mailchimp",
    ]);
  });

  it("drops blanks and case-insensitive duplicates", () => {
    const content = makeContent({
      nextWeek: ["Finish SOP doc", "  "],
      inProgress: ["finish sop doc ", "Book hotel"],
      blockers: [],
    });
    expect(commitmentsFrom(content)).toEqual(["Finish SOP doc", "Book hotel"]);
  });

  it("is empty when nothing was promised", () => {
    const content = makeContent({ nextWeek: [], inProgress: [], blockers: [] });
    expect(commitmentsFrom(content)).toEqual([]);
  });

  it("caps the list", () => {
    const nextWeek = Array.from({ length: 40 }, (_, i) => `Task ${i}`);
    expect(commitmentsFrom(makeContent({ nextWeek }))).toHaveLength(30);
  });
});

describe("countFollowUps / sortFollowUps", () => {
  const items = [
    followUp("a", "done"),
    followUp("b", "not_mentioned"),
    followUp("c", "in_progress"),
    followUp("d", "done"),
  ];

  it("counts each status", () => {
    expect(countFollowUps(items)).toEqual({ done: 2, in_progress: 1, not_mentioned: 1, total: 4 });
  });

  it("puts not-mentioned items first and keeps the rest stable", () => {
    expect(sortFollowUps(items).map((f) => f.item)).toEqual(["b", "c", "a", "d"]);
  });
});

describe("listHas", () => {
  it("matches ignoring case and spaces", () => {
    expect(listHas(["Book hotel"], " book HOTEL ")).toBe(true);
    expect(listHas(["Book hotel"], "Book flights")).toBe(false);
  });
});
