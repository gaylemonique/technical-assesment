import { describe, expect, it } from "vitest";

import { makeContent } from "./fixtures.test-utils";
import { formatHours, toEmailText, toSlackText, type RenderContext } from "./format";

const context: RenderContext = { clientName: "Acme", contactName: "Dana", weekStart: "2026-12-14" };

describe("toEmailText", () => {
  it("renders greeting, summary, sections, hours and sign-off", () => {
    expect(toEmailText(makeContent(), context)).toBe(
      [
        "Hi Dana,",
        "Busy week: inbox cleared and the launch email is drafted.",
        "Completed this week:\n- Cleared the support inbox\n- Booked travel for the offsite",
        "In progress:\n- Drafting the launch email",
        "Blockers:\n- No access to Mailchimp (Ask: Please add me as an editor)",
        "Next week:\n- Send the launch email",
        "Hours worked: 12.5 hours",
        "Best regards,",
      ].join("\n\n"),
    );
  });

  it("falls back to a generic greeting without a contact name", () => {
    expect(toEmailText(makeContent(), { ...context, contactName: null })).toMatch(/^Hi there,/);
    expect(toEmailText(makeContent(), { ...context, contactName: "  " })).toMatch(/^Hi there,/);
  });

  it("omits empty sections, blocker asks that are null, and missing hours", () => {
    const text = toEmailText(
      makeContent({
        inProgress: [],
        nextWeek: [],
        blockers: [{ issue: "Waiting on invoice", ask: null }],
        hoursWorked: null,
      }),
      context,
    );
    expect(text).not.toContain("In progress");
    expect(text).not.toContain("Next week");
    expect(text).not.toContain("Hours worked");
    expect(text).toContain("- Waiting on invoice\n");
    expect(text).not.toContain("Ask:");
  });
});

describe("toSlackText", () => {
  it("uses bold headings, bullets and shows blocker asks", () => {
    expect(toSlackText(makeContent(), context)).toBe(
      [
        "*Week of Dec 14 – Update for Acme*\nBusy week: inbox cleared and the launch email is drafted.",
        "*Completed this week*\n• Cleared the support inbox\n• Booked travel for the offsite",
        "*In progress*\n• Drafting the launch email",
        "*Blockers*\n• No access to Mailchimp — *Ask:* Please add me as an editor",
        "*Next week*\n• Send the launch email",
        "*Hours worked:* 12.5 hours",
      ].join("\n\n"),
    );
  });

  it("omits empty sections", () => {
    const text = toSlackText(
      makeContent({
        accomplishments: [],
        inProgress: [],
        blockers: [],
        nextWeek: [],
        hoursWorked: null,
      }),
      context,
    );
    expect(text).toBe(
      "*Week of Dec 14 – Update for Acme*\nBusy week: inbox cleared and the launch email is drafted.",
    );
  });
});

describe("formatHours", () => {
  it("pluralizes and trims long decimals", () => {
    expect(formatHours(1)).toBe("1 hour");
    expect(formatHours(0)).toBe("0 hours");
    expect(formatHours(7.333333)).toBe("7.33 hours");
  });
});

describe("follow-ups", () => {
  const content = makeContent({
    followUps: [
      { commitment: "Send the launch email", status: "done", note: "Sent Tuesday" },
      { commitment: "Fix Mailchimp access", status: "not_mentioned", note: null },
    ],
  });

  it("puts last week's commitments first in the email, with status and note", () => {
    const text = toEmailText(content, context);
    expect(text).toContain(
      "Following up on last week:\n- Send the launch email — Done (Sent Tuesday)\n- Fix Mailchimp access — No update yet",
    );
    expect(text.indexOf("Following up")).toBeLessThan(text.indexOf("Completed this week"));
  });

  it("uses status icons instead of bullets in Slack", () => {
    const text = toSlackText(content, context);
    expect(text).toContain("*Following up on last week*\n✅ Send the launch email — Sent Tuesday");
    expect(text).toContain("▫️ Fix Mailchimp access");
  });

  it("omits the section when there is nothing to follow up", () => {
    expect(toEmailText(makeContent(), context)).not.toContain("Following up");
  });
});
