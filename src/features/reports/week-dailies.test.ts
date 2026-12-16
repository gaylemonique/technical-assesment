import { describe, expect, it } from "vitest";

import { makeContent } from "./fixtures.test-utils";
import { appendNotes, dailiesToNotes } from "./week-dailies";

describe("dailiesToNotes", () => {
  it("writes one block per day, oldest first, with every section that has items", () => {
    const notes = dailiesToNotes([
      {
        reportDate: "2026-12-16",
        content: makeContent({
          accomplishments: ["Fixed the mobile nav"],
          inProgress: [],
          blockers: [],
          nextWeek: [],
          hoursWorked: null,
        }),
      },
      {
        reportDate: "2026-12-15",
        content: makeContent({
          accomplishments: ["Finished the homepage design"],
          inProgress: ["Contact form"],
          blockers: [{ issue: "No logo SVG", ask: "Send the SVG" }],
          nextWeek: ["Wire the contact form"],
          hoursWorked: 3.5,
        }),
      },
    ]);

    expect(notes).toBe(
      [
        "Tue, Dec 15, 2026",
        "Done:",
        "- Finished the homepage design",
        "In progress:",
        "- Contact form",
        "Blockers:",
        "- No logo SVG (asked: Send the SVG)",
        "Planned next:",
        "- Wire the contact form",
        "Hours: 3.5 hours",
        "",
        "Wed, Dec 16, 2026",
        "Done:",
        "- Fixed the mobile nav",
      ].join("\n"),
    );
  });

  it("is empty when there are no dailies", () => {
    expect(dailiesToNotes([])).toBe("");
  });
});

describe("appendNotes", () => {
  it("adds after what the user typed, with a blank line between", () => {
    expect(appendNotes("fri - invoices\n", "Mon, Dec 14")).toBe("fri - invoices\n\nMon, Dec 14");
  });

  it("fills an empty box directly", () => {
    expect(appendNotes("  ", "Mon, Dec 14")).toBe("Mon, Dec 14");
  });
});
