import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Client } from "@/features/clients/schemas";

import { SAMPLE_NOTES } from "../sample-notes";
import { NewReportForm } from "./new-report-form";

const reportActions = vi.hoisted(() => ({ generateReportAction: vi.fn() }));
const clientActions = vi.hoisted(() => ({
  createClientAction: vi.fn(),
  updateClientAction: vi.fn(),
  deleteClientAction: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("../actions", () => reportActions);
vi.mock("@/features/clients/actions", () => clientActions);
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const clients: Client[] = [
  {
    id: "1b4e28ba-2fa1-41d2-883f-0016d3cca427",
    name: "Acme Coaching",
    contactName: "Mark",
    tone: "friendly",
    styleNotes: null,
    createdAt: "2026-12-01T00:00:00Z",
  },
  {
    id: "6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b",
    name: "Brightline Legal",
    contactName: "Ana",
    tone: "formal",
    styleNotes: null,
    createdAt: "2026-12-02T00:00:00Z",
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

  it("defaults the week to a Monday", () => {
    render(<NewReportForm clients={clients} />);
    const value = (screen.getByLabelText("Week") as HTMLInputElement).value;
    const [year, month, day] = value.split("-").map(Number);
    expect(new Date(year, month - 1, day).getDay()).toBe(1);
  });

  it("generates the report and opens it", async () => {
    const user = userEvent.setup();
    render(<NewReportForm clients={clients} />);

    await user.click(screen.getByRole("button", { name: "Paste sample notes" }));
    await user.click(screen.getByRole("radio", { name: "Concise" }));
    await user.click(generate());

    expect(reportActions.generateReportAction).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: clients[0].id, rawNotes: SAMPLE_NOTES, tone: "concise" }),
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

  it("asks for a first client when there are none", async () => {
    clientActions.createClientAction.mockResolvedValue({ ok: true, data: clients[1] });
    const user = userEvent.setup();
    render(<NewReportForm clients={[]} />);

    expect(screen.getByRole("heading", { name: "First, who is the report for?" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add client and continue" }));
    expect(screen.getByText("Client name is required.")).toBeInTheDocument();
    expect(clientActions.createClientAction).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Client name"), "Brightline Legal");
    await user.click(screen.getByRole("button", { name: "Add client and continue" }));

    expect(await screen.findByLabelText("Client")).toHaveValue(clients[1].id);
    expect(screen.getByRole("radio", { name: "Formal" })).toBeChecked();
  });
});
