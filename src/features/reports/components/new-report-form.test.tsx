import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Client } from "@/features/clients/schemas";
import type { Project } from "@/features/projects/schemas";

import {
  addWeeks,
  formatDay,
  formatWeekRange,
  latestWorkday,
  mondayOf,
  stepWorkday,
} from "../dates";
import { SAMPLE_NOTES } from "../sample-notes";
import { NewReportForm } from "./new-report-form";

const reportActions = vi.hoisted(() => ({
  generateReportAction: vi.fn(),
  getWeekDailiesNotesAction: vi.fn(),
}));
const clientActions = vi.hoisted(() => ({
  createClientAction: vi.fn(),
  updateClientAction: vi.fn(),
  deleteClientAction: vi.fn(),
}));
const projectActions = vi.hoisted(() => ({ createProjectAction: vi.fn() }));
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("../actions", () => reportActions);
vi.mock("@/features/agent/actions", () => ({ prepareWeekAction: vi.fn() }));
vi.mock("@/features/clients/actions", () => clientActions);
vi.mock("@/features/projects/actions", () => projectActions);
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const clients: Client[] = [
  {
    id: "1b4e28ba-2fa1-41d2-883f-0016d3cca427",
    name: "Acme Coaching",
    contactName: "Mark",
    tone: "friendly",
    reportKind: "weekly",
    styleNotes: null,
    createdAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b",
    name: "Brightline Legal",
    contactName: "Ana",
    tone: "formal",
    reportKind: "daily",
    styleNotes: null,
    createdAt: "2026-12-02T00:00:00Z",
  },
];

const projects: Project[] = [
  {
    id: "5a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d",
    clientId: clients[0].id,
    title: "Website redesign",
    description: null,
    archived: false,
    createdAt: "2026-12-03T00:00:00Z",
  },
  {
    id: "6b2c3d4e-5f6a-4b7c-8d9e-9f0a1b2c3d4e",
    clientId: clients[0].id,
    title: "Old newsletter",
    description: null,
    archived: true,
    createdAt: "2026-12-03T00:00:00Z",
  },
  {
    id: "7c3d4e5f-6a7b-4c8d-9e0f-0a1b2c3d4e5f",
    clientId: clients[1].id,
    title: "Contract review",
    description: null,
    archived: false,
    createdAt: "2026-12-03T00:00:00Z",
  },
];

const generate = () => screen.getByRole("button", { name: "Generate report" });

describe("NewReportForm", () => {
  beforeEach(() => {
    reportActions.generateReportAction.mockResolvedValue({
      ok: true,
      data: { id: "8d0f7a4e-5c1b-4e7a-9a43-0d6b2c3f1a11" },
    });
  });

  it("keeps Generate disabled until the notes are long enough", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);

    expect(generate()).toBeDisabled();
    await user.type(screen.getByLabelText("This week's notes"), "too short");
    expect(generate()).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    expect(screen.getByLabelText("This week's notes")).toHaveValue(SAMPLE_NOTES);
    expect(generate()).toBeEnabled();
  });

  it("shows a short-notes error after leaving the field", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);

    await user.type(screen.getByLabelText("This week's notes"), "hi");
    await user.tab();

    expect(screen.getByText("Add a bit more detail (20+ characters).")).toBeInTheDocument();
    expect(screen.getByLabelText("This week's notes")).toHaveAttribute("aria-invalid", "true");
  });

  it("defaults the tone to the selected client's tone", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);

    expect(screen.getByRole("radio", { name: "Friendly" })).toBeChecked();
    await user.selectOptions(screen.getByLabelText("Client"), "Brightline Legal");
    expect(screen.getByRole("radio", { name: "Formal" })).toBeChecked();
  });

  it("defaults to this week and steps back a week at a time", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);
    const thisWeek = mondayOf(new Date());
    const week = screen.getByRole("group", { name: "Week" });

    expect(week).toHaveTextContent(formatWeekRange(thisWeek));
    expect(screen.getByRole("button", { name: "Next week" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Previous week" }));
    expect(week).toHaveTextContent(formatWeekRange(addWeeks(thisWeek, -1)));

    await user.click(screen.getByRole("button", { name: "Back to this week" }));
    expect(week).toHaveTextContent(formatWeekRange(thisWeek));
  });

  it("switches to a daily report for a daily client and steps by workday", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);
    expect(screen.getByRole("radio", { name: "Weekly" })).toBeChecked();

    await user.selectOptions(screen.getByLabelText("Client"), "Brightline Legal");
    expect(screen.getByRole("radio", { name: "Daily" })).toBeChecked();
    expect(screen.getByLabelText("Today's notes")).toBeInTheDocument();

    const today = latestWorkday(new Date());
    const dayGroup = screen.getByRole("group", { name: "Day" });
    expect(dayGroup).toHaveTextContent(formatDay(today));
    expect(screen.getByRole("button", { name: "Next workday" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Previous workday" }));
    expect(dayGroup).toHaveTextContent(formatDay(stepWorkday(today, -1)));

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.click(generate());
    expect(reportActions.generateReportAction).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: clients[1].id,
        kind: "daily",
        reportDate: stepWorkday(today, -1),
      }),
    );
  });

  it("generates the report and opens it", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.click(screen.getByRole("radio", { name: "Concise" }));
    await user.click(generate());

    expect(reportActions.generateReportAction).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: clients[0].id,
        kind: "weekly",
        reportDate: mondayOf(new Date()),
        rawNotes: SAMPLE_NOTES,
        tone: "concise",
      }),
    );
    expect(router.push).toHaveBeenCalledWith("/reports/8d0f7a4e-5c1b-4e7a-9a43-0d6b2c3f1a11");
  });

  it("shows the server's error with a retry", async () => {
    reportActions.generateReportAction.mockResolvedValueOnce({
      ok: false,
      error: { code: "RATE_LIMITED", message: "Too many requests. Try again in a minute." },
    });
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.click(generate());

    expect(
      await screen.findByText("Too many requests. Try again in a minute."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(reportActions.generateReportAction).toHaveBeenCalledTimes(2);
    expect(router.push).toHaveBeenCalled();
  });

  it("lets a first-time user name the client and generate in one step", async () => {
    clientActions.createClientAction.mockResolvedValue({ ok: true, data: clients[0] });
    const user = userEvent.setup();
    render(<NewReportForm clients={[]} />);

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    expect(generate()).toBeDisabled();

    await user.type(screen.getByLabelText("Who is it for?"), "  Acme Coaching ");
    await user.click(generate());

    expect(clientActions.createClientAction).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Acme Coaching", tone: "friendly", reportKind: "weekly" }),
    );
    expect(reportActions.generateReportAction).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: clients[0].id, rawNotes: SAMPLE_NOTES }),
    );
    expect(router.push).toHaveBeenCalledWith("/reports/8d0f7a4e-5c1b-4e7a-9a43-0d6b2c3f1a11");
  });

  it("shows a duplicate client name on the name field and skips generation", async () => {
    clientActions.createClientAction.mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "You already have a client with that name." },
    });
    const user = userEvent.setup();
    render(<NewReportForm clients={[]} />);

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.type(screen.getByLabelText("Who is it for?"), "Acme Coaching");
    await user.click(generate());

    expect(
      await screen.findByText("You already have a client with that name."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Who is it for?")).toHaveAttribute("aria-invalid", "true");
    expect(reportActions.generateReportAction).not.toHaveBeenCalled();
  });

  it("offers only the selected client's active projects", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} projects={projects} />);

    const project = screen.getByLabelText("Project");
    const options = () => [...project.querySelectorAll("option")].map((o) => o.textContent);
    expect(options()).toEqual(["No project: a general update", "Website redesign", "New project…"]);

    await user.selectOptions(screen.getByLabelText("Client"), "Brightline Legal");
    expect(options()).toContain("Contract review");
    expect(options()).not.toContain("Website redesign");
  });

  it("generates a report about the picked project", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} projects={projects} />);

    await user.selectOptions(screen.getByLabelText("Project"), "Website redesign");
    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.click(generate());

    expect(reportActions.generateReportAction).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: clients[0].id, projectId: projects[0].id }),
    );
  });

  it("creates a new project from its title, then generates about it", async () => {
    const user = userEvent.setup();
    const created = { ...projects[0], id: "8d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f6a", title: "Launch" };
    projectActions.createProjectAction.mockResolvedValue({ ok: true, data: created });
    render(<NewReportForm clients={clients} projects={projects} />);

    await user.selectOptions(screen.getByLabelText("Project"), "New project…");
    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    expect(generate()).toBeDisabled();

    await user.type(screen.getByLabelText("Project title"), "Launch");
    await user.click(generate());

    expect(projectActions.createProjectAction).toHaveBeenCalledWith({
      clientId: clients[0].id,
      title: "Launch",
      description: "",
    });
    expect(reportActions.generateReportAction).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: created.id }),
    );
  });

  it("shows a duplicate project title on its field and skips generation", async () => {
    const user = userEvent.setup();
    projectActions.createProjectAction.mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "This client already has a project with that title." },
    });
    render(<NewReportForm clients={clients} projects={projects} />);

    await user.selectOptions(screen.getByLabelText("Project"), "New project…");
    await user.type(screen.getByLabelText("Project title"), "Website redesign");
    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.click(generate());

    expect(
      await screen.findByText("This client already has a project with that title."),
    ).toBeInTheDocument();
    expect(reportActions.generateReportAction).not.toHaveBeenCalled();
  });

  it("fills a weekly's notes from that week's dailies for the picked project", async () => {
    const user = userEvent.setup();
    reportActions.getWeekDailiesNotesAction.mockResolvedValue({
      ok: true,
      data: { days: 2, notes: "Mon, Dec 14, 2026\nDone:\n- Homepage design" },
    });
    render(<NewReportForm clients={clients} projects={projects} />);

    await user.selectOptions(screen.getByLabelText("Project"), "Website redesign");
    await user.type(screen.getByLabelText("This week's notes"), "fri - invoices");
    await user.click(screen.getByRole("button", { name: "Fill from this week's dailies" }));

    expect(reportActions.getWeekDailiesNotesAction).toHaveBeenCalledWith({
      clientId: clients[0].id,
      projectId: projects[0].id,
      weekStart: mondayOf(new Date()),
    });
    expect(screen.getByLabelText("This week's notes")).toHaveValue(
      "fri - invoices\n\nMon, Dec 14, 2026\nDone:\n- Homepage design",
    );
    expect(await screen.findByText(/Added 2 daily updates/)).toBeInTheDocument();
  });

  it("says so when the week has no dailies, leaving the notes alone", async () => {
    const user = userEvent.setup();
    reportActions.getWeekDailiesNotesAction.mockResolvedValue({
      ok: true,
      data: { days: 0, notes: "" },
    });
    render(<NewReportForm clients={clients} />);

    await user.click(screen.getByRole("button", { name: "Fill from this week's dailies" }));

    expect(await screen.findByText(/No daily updates for/)).toBeInTheDocument();
    expect(screen.getByLabelText("This week's notes")).toHaveValue("");
  });

  it("only offers the dailies on a weekly report", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);
    await user.click(screen.getByRole("radio", { name: "Daily" }));
    expect(
      screen.queryByRole("button", { name: "Fill from this week's dailies" }),
    ).not.toBeInTheDocument();
  });
});
