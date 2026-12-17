import { describe, expect, it } from "vitest";

import { answersToNotes, composeWeekNotes } from "./format";

const questions = [
  { question: "Did the homepage copy go to Dana?", reason: "Promised in last week's report" },
  { question: "Any hours for Thursday?", reason: "Style notes ask for hours" },
];

describe("answersToNotes", () => {
  it("turns answered questions into a notes block and skips blank answers", () => {
    expect(answersToNotes(questions, ["  yes,   sent Wed  ", " "])).toBe(
      "Follow-ups from the Friday check:\n- Did the homepage copy go to Dana? yes, sent Wed",
    );
  });

  it("is empty when nothing was answered", () => {
    expect(answersToNotes(questions, ["", ""])).toBe("");
    expect(answersToNotes([], [])).toBe("");
  });
});

describe("composeWeekNotes", () => {
  const dailies = "Tue, Dec 15\nDone:\n- Shipped it";

  it("adds the dailies after the VA's notes, then the answers", () => {
    expect(composeWeekNotes("fri - call with Dana\n", dailies, questions, ["yes", ""])).toBe(
      [
        "fri - call with Dana",
        dailies,
        "Follow-ups from the Friday check:\n- Did the homepage copy go to Dana? yes",
      ].join("\n\n"),
    );
  });

  it("doesn't add the dailies twice", () => {
    const current = `my notes\n\n${dailies}`;
    expect(composeWeekNotes(current, dailies, questions, ["", ""])).toBe(current);
  });

  it("works with no notes and no dailies", () => {
    expect(composeWeekNotes("", "", questions, ["", "6h"])).toBe(
      "Follow-ups from the Friday check:\n- Any hours for Thursday? 6h",
    );
  });
});
