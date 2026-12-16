import { describe, expect, it } from "vitest";

import { changedFields, describeEdits, isContentEdited } from "./diff";
import { makeContent } from "./fixtures.test-utils";

describe("changedFields / isContentEdited", () => {
  it("lists only the fields that differ", () => {
    const edited = makeContent({ summary: "Shorter.", hoursWorked: null });
    expect(changedFields(makeContent(), edited)).toEqual(["summary", "hoursWorked"]);
    expect(isContentEdited(makeContent(), edited)).toBe(true);
    expect(isContentEdited(makeContent(), makeContent())).toBe(false);
  });
});

describe("describeEdits", () => {
  it("renders each changed field as before/after text", () => {
    const final = makeContent({
      summary: "Inbox cleared, launch email drafted.",
      accomplishments: ["Cleared the support inbox"],
      blockers: [],
      hoursWorked: null,
    });
    expect(describeEdits(makeContent(), final)).toEqual([
      {
        field: "Summary",
        before: "Busy week: inbox cleared and the launch email is drafted.",
        after: "Inbox cleared, launch email drafted.",
      },
      {
        field: "Accomplishments",
        before: "- Cleared the support inbox\n- Booked travel for the offsite",
        after: "- Cleared the support inbox",
      },
      {
        field: "Blockers",
        before: "- No access to Mailchimp (ask: Please add me as an editor)",
        after: "(none)",
      },
      { field: "Hours worked", before: "12.5", after: "(none)" },
    ]);
  });

  it("is empty for an unedited report", () => {
    expect(describeEdits(makeContent(), makeContent())).toEqual([]);
  });
});
