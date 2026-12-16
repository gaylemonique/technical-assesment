import { describe, expect, it } from "vitest";

import { makeContent } from "./fixtures.test-utils";
import { closingLines, formatHours, toEmailText, toSlackText, type RenderContext } from "./format";

const context: RenderContext = { clientName: "Acme", contactName: "Dana", kind: "weekly" };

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

describe("daily wording", () => {
  it("names the sections for a day", () => {
    const daily = { ...context, kind: "daily" as const };
    const email = toEmailText(makeContent(), daily);
    expect(email).toContain("Completed today:\n- Cleared the support inbox");
    expect(email).toContain("Tomorrow:\n- Send the launch email");
    expect(email).not.toContain("Next week");

    const slack = toSlackText(makeContent(), daily);
    expect(slack).toContain("*Completed today*");
    expect(slack).toContain("*Tomorrow*");
  });
});

describe("closing lines (Settings: name and sign-off)", () => {
  const signed = (name: string | null, signOff: string | null): RenderContext => ({
    ...context,
    sender: { name, signOff },
  });

  it("keeps the default email closing when nothing is set", () => {
    expect(toEmailText(makeContent(), context).endsWith("\n\nBest regards,")).toBe(true);
  });

  it("signs the email with the user's sign-off and name", () => {
    expect(toEmailText(makeContent(), signed("Sam", "Thanks")).endsWith("\n\nThanks,\nSam")).toBe(
      true,
    );
  });

  it("uses the default sign-off above the name when only a name is set", () => {
    expect(closingLines(signed("Sam", null), "Best regards")).toEqual(["Best regards,", "Sam"]);
  });

  it("doesn't add a comma after a sign-off that ends in punctuation", () => {
    expect(closingLines(signed(null, "Cheers!"), "Best regards")).toEqual(["Cheers!"]);
  });

  it("leaves Slack unsigned until the user sets a name or sign-off", () => {
    expect(toSlackText(makeContent(), context)).not.toMatch(/Best regards/);
    expect(toSlackText(makeContent(), signed("Sam", "Thanks")).endsWith("\n\nThanks,\nSam")).toBe(
      true,
    );
  });

  it("treats blank values as unset", () => {
    expect(closingLines(signed("  ", "  "), null)).toEqual([]);
  });
});
