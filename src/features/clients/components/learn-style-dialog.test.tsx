import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Client } from "../schemas";
import { LearnStyleDialog, mergeStyleNotes } from "./learn-style-dialog";

const actions = vi.hoisted(() => ({ updateClientAction: vi.fn() }));
vi.mock("../actions", () => actions);

const client: Client = {
  id: "1b4e28ba-2fa1-41d2-883f-0016d3cca427",
  name: "Acme",
  contactName: "Mark",
  tone: "friendly",
  reportKind: "daily",
  styleNotes: "No emoji.",
  createdAt: "2026-12-01T00:00:00Z",
};

const result = {
  editedReports: 3,
  suggestions: [
    { rule: "Keep the summary to one sentence.", evidence: "Two sentences → one" },
    { rule: "Say “I” rather than “we”.", evidence: "We booked → I booked" },
  ],
};

function renderDialog(props: Partial<Parameters<typeof LearnStyleDialog>[0]> = {}) {
  const handlers = { onRetry: vi.fn(), onClose: vi.fn(), onApplied: vi.fn() };
  render(
    <LearnStyleDialog
      client={client}
      result={result}
      loading={false}
      error={null}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe("mergeStyleNotes", () => {
  it("appends rules as bullets under existing notes", () => {
    expect(mergeStyleNotes("No emoji.", ["Be brief.", " Use I. "])).toBe(
      "No emoji.\n- Be brief.\n- Use I.",
    );
    expect(mergeStyleNotes(null, ["Be brief."])).toBe("- Be brief.");
  });
});

describe("LearnStyleDialog", () => {
  beforeEach(() => {
    actions.updateClientAction.mockReset();
  });

  it("shows progress while reading edits", () => {
    renderDialog({ result: null, loading: true });
    expect(screen.getByText("Reading your edits to recent Acme reports…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });

  it("explains when there are no edits to learn from", () => {
    renderDialog({ result: { editedReports: 0, suggestions: [] } });
    expect(screen.getByText(/haven't changed any Acme drafts/)).toBeInTheDocument();
  });

  it("saves only the ticked suggestions, keeping existing notes", async () => {
    const user = userEvent.setup();
    const saved = { ...client, styleNotes: "No emoji.\n- Keep the summary to one sentence." };
    actions.updateClientAction.mockResolvedValue({ ok: true, data: saved });
    const { onApplied } = renderDialog();

    expect(screen.getByText("From your edits to 3 reports. Pick the ones to keep.")).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: /Say “I” rather than “we”/ }));
    await user.click(screen.getByRole("button", { name: "Add 1 style note" }));

    expect(actions.updateClientAction).toHaveBeenCalledWith({
      id: client.id,
      name: "Acme",
      contactName: "Mark",
      tone: "friendly",
      reportKind: "daily",
      styleNotes: "No emoji.\n- Keep the summary to one sentence.",
    });
    expect(onApplied).toHaveBeenCalledWith(saved, 1);
  });

  it("blocks saving when the notes would be too long", async () => {
    const user = userEvent.setup();
    renderDialog({ client: { ...client, styleNotes: "x".repeat(990) } });
    expect(screen.getByText(/would go over 1,000 characters/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add 2 style notes" })).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /one sentence/ }));
    await user.click(screen.getByRole("checkbox", { name: /rather than/ }));
    expect(screen.getByRole("button", { name: "Add style notes" })).toBeDisabled();
  });

  it("shows the save error", async () => {
    const user = userEvent.setup();
    actions.updateClientAction.mockResolvedValue({
      ok: false,
      error: { code: "INTERNAL", message: "Something went wrong." },
    });
    renderDialog();
    await user.click(screen.getByRole("button", { name: "Add 2 style notes" }));
    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
  });

  it("offers a retry when reading fails", async () => {
    const user = userEvent.setup();
    const { onRetry } = renderDialog({ result: null, error: "The report writer is unavailable." });
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });
});
