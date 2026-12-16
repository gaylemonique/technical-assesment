import { describe, expect, it } from "vitest";

import { fromDraft, sameContent, toDraft, validateDraft } from "./draft";
import type { ReportContent } from "./schemas";

const content: ReportContent = {
  subject: "Weekly update",
  summary: "Good week.",
  accomplishments: ["Shipped the newsletter"],
  inProgress: ["Inbox cleanup"],
  blockers: [{ issue: "Need Canva access", ask: null }],
  nextWeek: ["Plan January posts"],
  hoursWorked: 32.5,
  followUps: [],
};

describe("toDraft / fromDraft", () => {
  it("round-trips content unchanged", () => {
    expect(fromDraft(toDraft(content))).toEqual(content);
  });

  it("gives every list item a unique id", () => {
    const draft = toDraft({ ...content, accomplishments: ["a", "b"] });
    const ids = [...draft.accomplishments, ...draft.inProgress].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("trims text and drops empty rows", () => {
    const draft = toDraft(content);
    draft.subject = "  Subject  ";
    draft.accomplishments.push({ id: "x", text: "   " });
    draft.blockers.push({ id: "y", issue: "", ask: "anything" });
    draft.blockers[0].ask = "  ";
    const result = fromDraft(draft);
    expect(result.subject).toBe("Subject");
    expect(result.accomplishments).toEqual(["Shipped the newsletter"]);
    expect(result.blockers).toEqual([{ issue: "Need Canva access", ask: null }]);
  });

  it("maps empty hours to null and text to a number", () => {
    const draft = toDraft(content);
    draft.hours = "";
    expect(fromDraft(draft).hoursWorked).toBeNull();
    draft.hours = "40";
    expect(fromDraft(draft).hoursWorked).toBe(40);
  });
});

describe("validateDraft", () => {
  it("accepts valid content", () => {
    expect(validateDraft(toDraft(content)).ok).toBe(true);
  });

  it("reports an empty subject and bad hours", () => {
    const draft = toDraft(content);
    draft.subject = " ";
    draft.hours = "200";
    const result = validateDraft(draft);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toEqual([
        "Subject can't be empty.",
        "Hours must be a number between 0 and 168.",
      ]);
    }
  });
});

describe("sameContent", () => {
  it("compares by value", () => {
    expect(sameContent(content, structuredClone(content))).toBe(true);
    expect(sameContent(content, { ...content, summary: "Other" })).toBe(false);
  });
});

describe("follow-ups in the draft", () => {
  it("round-trips follow-ups, trimming notes and dropping empty commitments", () => {
    const draft = toDraft({
      ...content,
      followUps: [{ commitment: "Send the launch email", status: "done", note: null }],
    });
    draft.followUps[0].note = "  Sent Tuesday ";
    draft.followUps.push({ id: "x", commitment: "  ", status: "in_progress", note: "" });

    expect(fromDraft(draft).followUps).toEqual([
      { commitment: "Send the launch email", status: "done", note: "Sent Tuesday" },
    ]);
  });
});
