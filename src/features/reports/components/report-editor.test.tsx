import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Report } from "../schemas";
import { ReportEditor } from "./report-editor";

const actions = vi.hoisted(() => ({
  updateReportContentAction: vi.fn(),
  regenerateReportAction: vi.fn(),
  deleteReportAction: vi.fn(),
  markReportCopiedAction: vi.fn(),
  generateReportAction: vi.fn(),
}));
vi.mock("../actions", () => actions);
vi.mock("../format", () => ({
  toEmailText: (content: { subject: string; accomplishments: string[] }) =>
    `EMAIL ${content.subject}\n${content.accomplishments.join("\n")}`,
  toSlackText: (content: { subject: string }) => `SLACK ${content.subject}`,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const report: Report = {
  id: "8d0f7a4e-5c1b-4e7a-9a43-0d6b2c3f1a11",
  clientId: "1b4e28ba-2fa1-41d2-883f-0016d3cca427",
  clientName: "Acme Coaching",
  projectId: null,
  projectTitle: null,
  kind: "weekly",
  weekStart: "2026-12-14",
  reportDate: "2026-12-14",
  rawNotes: "mon - inbox zero, booked podcast guest",
  tone: "friendly",
  generatedContent: {
    subject: "Week of Dec 14",
    summary: "A steady week.",
    accomplishments: ["Cleared the inbox", "Booked the podcast guest"],
    inProgress: [],
    blockers: [],
    nextWeek: ["Finish the SOP"],
    hoursWorked: 31.5,
  },
  finalContent: {
    subject: "Week of Dec 14",
    summary: "A steady week.",
    accomplishments: ["Cleared the inbox", "Booked the podcast guest"],
    inProgress: [],
    blockers: [],
    nextWeek: ["Finish the SOP"],
    hoursWorked: 31.5,
  },
  followUps: [],
  model: "claude-opus-5-5",
  generationMs: 14_200,
  copiedAt: null,
  createdAt: "2026-12-18T09:00:00Z",
  updatedAt: "2026-12-18T09:00:00Z",
};

function accomplishments() {
  return within(screen.getByRole("region", { name: "Accomplishments" }));
}

describe("ReportEditor", () => {
  beforeEach(() => {
    actions.updateReportContentAction.mockResolvedValue({ ok: true, data: report });
  });

  it("shows the report header", () => {
    render(<ReportEditor report={report} contactName="Mark" />);
    expect(screen.getByRole("heading", { level: 1, name: "Acme Coaching" })).toBeInTheDocument();
    expect(screen.getByText("Drafted in 14s")).toBeInTheDocument();
    expect(screen.getByText("Not copied yet")).toBeInTheDocument();
    expect(screen.getByText("All changes saved")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("adds, edits and removes list items and tracks unsaved changes", async () => {
    const user = userEvent.setup();
    render(<ReportEditor report={report} contactName="Mark" />);

    await user.click(accomplishments().getByRole("button", { name: "Add accomplishment" }));
    const added = accomplishments().getByRole("textbox", { name: "Accomplishments, item 3" });
    expect(added).toHaveFocus();
    // An empty new row isn't a change worth saving yet.
    expect(screen.getByText("All changes saved")).toBeInTheDocument();

    await user.type(added, "Sent the newsletter");
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Sent the newsletter");

    await user.click(accomplishments().getByRole("button", { name: "Remove accomplishment 3" }));
    expect(accomplishments().getAllByRole("textbox")).toHaveLength(2);
    expect(screen.getByText("All changes saved")).toBeInTheDocument();
  });

  it("saves the edited content", async () => {
    const user = userEvent.setup();
    render(<ReportEditor report={report} contactName="Mark" />);

    const first = accomplishments().getByRole("textbox", { name: "Accomplishments, item 1" });
    await user.clear(first);
    await user.type(first, "Cleared 140 emails");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(actions.updateReportContentAction).toHaveBeenCalledWith({
      reportId: report.id,
      content: {
        ...report.finalContent,
        accomplishments: ["Cleared 140 emails", "Booked the podcast guest"],
      },
    });
    expect(await screen.findByText("All changes saved")).toBeInTheDocument();
  });

  it("shows a save error and keeps the edits", async () => {
    actions.updateReportContentAction.mockResolvedValue({
      ok: false,
      error: { code: "INTERNAL", message: "Something went wrong. Please try again." },
    });
    const user = userEvent.setup();
    render(<ReportEditor report={report} contactName="Mark" />);

    await user.type(screen.getByLabelText("Subject"), "!");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Not saved: Something went wrong. Please try again."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Subject")).toHaveValue("Week of Dec 14!");
  });

  it("blocks saving while the subject is empty", async () => {
    const user = userEvent.setup();
    render(<ReportEditor report={report} contactName="Mark" />);

    await user.clear(screen.getByLabelText("Subject"));

    expect(screen.getByText("Subject can't be empty.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("autosaves after a pause in typing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<ReportEditor report={report} contactName="Mark" />);

      await user.type(screen.getByLabelText("Summary"), " More soon.");
      expect(actions.updateReportContentAction).not.toHaveBeenCalled();

      await act(() => vi.advanceTimersByTimeAsync(1600));
      expect(actions.updateReportContentAction).toHaveBeenCalledTimes(1);
      expect(actions.updateReportContentAction.mock.calls[0][0].content.summary).toBe(
        "A steady week. More soon.",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("hides the commitments panel when there was no previous report", () => {
    render(<ReportEditor report={report} contactName="Mark" />);
    expect(
      screen.queryByRole("region", { name: "Last week's commitments" }),
    ).not.toBeInTheDocument();
  });

  it("checks last week's commitments and carries a missed one into next week", async () => {
    const user = userEvent.setup();
    render(
      <ReportEditor
        report={{
          ...report,
          followUps: [
            { item: "Book the podcast guest", status: "done", evidence: "booked podcast guest" },
            { item: "Chase the Acme invoice", status: "not_mentioned", evidence: null },
            { item: "Finish the SOP", status: "in_progress", evidence: null },
          ],
        }}
        contactName="Mark"
      />,
    );

    const panel = within(screen.getByRole("region", { name: "Last week's commitments" }));
    expect(panel.getByText(/1 of 3 not in this week's notes/)).toBeInTheDocument();
    expect(panel.getByText("booked podcast guest")).toBeInTheDocument();
    // Already in next week's plan, so there's nothing to add.
    expect(panel.getByText("In next week's plan.")).toBeInTheDocument();

    await user.click(
      panel.getByRole("button", { name: "Add to next week: Chase the Acme invoice" }),
    );

    const nextWeek = within(screen.getByRole("region", { name: "Next week" }));
    expect(nextWeek.getByDisplayValue("Chase the Acme invoice")).toBeInTheDocument();
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();
    expect(
      panel.queryByRole("button", { name: /Add to next week: Chase the Acme invoice/ }),
    ).not.toBeInTheDocument();
  });

  it("labels a daily report by its day and plans for tomorrow", async () => {
    const user = userEvent.setup();
    render(
      <ReportEditor
        report={{
          ...report,
          kind: "daily",
          reportDate: "2026-12-15",
          followUps: [{ item: "Chase the Acme invoice", status: "not_mentioned", evidence: null }],
        }}
        contactName="Mark"
      />,
    );

    expect(screen.getByText("Daily update for Tue, Dec 15, 2026")).toBeInTheDocument();
    const panel = within(screen.getByRole("region", { name: "Commitments from your last update" }));
    expect(panel.getByText(/1 of 1 not in today's notes/)).toBeInTheDocument();

    await user.click(
      panel.getByRole("button", { name: "Add to tomorrow: Chase the Acme invoice" }),
    );
    const tomorrow = within(screen.getByRole("region", { name: "Tomorrow" }));
    expect(tomorrow.getByDisplayValue("Chase the Acme invoice")).toBeInTheDocument();
  });
});
