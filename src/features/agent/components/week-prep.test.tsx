import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WeekPrep } from "./week-prep";

const actions = vi.hoisted(() => ({ prepareWeekAction: vi.fn() }));
vi.mock("../actions", () => actions);

const props = {
  clientId: "22222222-2222-4222-8222-222222222222",
  projectId: null,
  weekStart: "2026-12-14",
  notes: "fri - call with Dana",
};

const plan = {
  steps: [
    { tool: "read_week_dailies", label: "Read 2 daily updates" },
    { tool: "read_last_week_promises", label: "Checked 1 promise from Dec 7 – 11" },
  ],
  summary: "Homepage and contact form shipped.",
  questions: [{ question: "Did the homepage copy go to Dana?", reason: "Promised last week" }],
  dailiesNotes: "Tue, Dec 15\nDone:\n- Shipped it",
  days: 2,
};

beforeEach(() => {
  actions.prepareWeekAction.mockReset();
});

describe("WeekPrep", () => {
  it("checks the week, shows what it read and asks about gaps", async () => {
    actions.prepareWeekAction.mockResolvedValue({ ok: true, data: plan });
    const onApply = vi.fn();
    render(<WeekPrep {...props} onApply={onApply} />);

    await userEvent.click(screen.getByRole("button", { name: "Check my week" }));

    expect(actions.prepareWeekAction).toHaveBeenCalledWith(props);
    expect(await screen.findByText("Read 2 daily updates")).toBeInTheDocument();
    expect(screen.getByText("Homepage and contact form shipped.")).toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText("Did the homepage copy go to Dana?"),
      "yes, sent Wed",
    );
    await userEvent.click(screen.getByRole("button", { name: "Add to my notes" }));

    expect(onApply).toHaveBeenCalledWith(
      [
        "fri - call with Dana",
        plan.dailiesNotes,
        "Follow-ups from the Friday check:\n- Did the homepage copy go to Dana? yes, sent Wed",
      ].join("\n\n"),
    );
    expect(screen.getByText(/Added\. Review your notes/)).toBeInTheDocument();
  });

  it("says when nothing is missing", async () => {
    actions.prepareWeekAction.mockResolvedValue({
      ok: true,
      data: { ...plan, questions: [], dailiesNotes: "", days: 0 },
    });
    render(<WeekPrep {...props} onApply={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Check my week" }));
    expect(await screen.findByText("Nothing missing for this week.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to my notes" })).toBeDisabled();
  });

  it("shows the error when the check fails", async () => {
    actions.prepareWeekAction.mockResolvedValue({
      ok: false,
      error: { code: "AI_UNAVAILABLE", message: "Try again shortly." },
    });
    render(<WeekPrep {...props} onApply={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Check my week" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again shortly.");
  });
});
