import { beforeEach, describe, expect, it, vi } from "vitest";

import { getClient } from "@/features/clients/queries";
import type { Client } from "@/features/clients/schemas";
import { AppError } from "@/lib/action-result";
import type { ReportGenerationResult } from "@/lib/ai/report-generator";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import { makeContent, makeReport } from "./fixtures.test-utils";
import * as repo from "./repository";
import {
  deleteReport,
  generateReport,
  markReportCopied,
  regenerateReport,
  updateReportContent,
} from "./service";

vi.mock("./repository");
vi.mock("@/features/clients/queries");
// The real generator would build an Anthropic client; tests always inject a fake.
vi.mock("@/lib/ai/report-generator", () => ({ generateReportContent: vi.fn() }));

const supabase = {} as SupabaseServerClient;
const userId = "33333333-3333-4333-8333-333333333333";

const client: Client = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Acme",
  contactName: "Dana",
  tone: "friendly",
  styleNotes: "No emoji",
  createdAt: "2026-12-01T00:00:00Z",
};

const aiResult: ReportGenerationResult = {
  content: makeContent({ summary: "Fresh AI summary." }),
  model: "claude-opus-5-5",
  inputTokens: 1000,
  outputTokens: 500,
  durationMs: 3200,
};

const generate = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  generate.mockResolvedValue(aiResult);
  vi.mocked(getClient).mockResolvedValue(client);
});

describe("generateReport", () => {
  const input = {
    clientId: client.id,
    weekStart: "2026-12-14",
    rawNotes: "mon: inbox zero. tue: travel booked",
    tone: "formal" as const,
  };

  it("generates, stores the draft as both generated and final content, and logs the event", async () => {
    const stored = makeReport({ id: "r1" });
    vi.mocked(repo.insertReport).mockResolvedValue(stored);

    await expect(generateReport(supabase, userId, input, { generate })).resolves.toBe(stored);

    expect(generate).toHaveBeenCalledWith({
      rawNotes: input.rawNotes,
      tone: "formal",
      weekStart: "2026-12-14",
      clientName: "Acme",
      contactName: "Dana",
      styleNotes: "No emoji",
      carryOver: null,
    });
    expect(repo.insertReport).toHaveBeenCalledWith(supabase, userId, {
      clientId: client.id,
      weekStart: "2026-12-14",
      rawNotes: input.rawNotes,
      tone: "formal",
      content: aiResult.content,
      model: "claude-opus-5-5",
      generationMs: 3200,
      inputTokens: 1000,
      outputTokens: 500,
    });
    expect(repo.insertReportEvent).toHaveBeenCalledWith(supabase, userId, "r1", "generated", {
      durationMs: 3200,
      model: "claude-opus-5-5",
      inputTokens: 1000,
      outputTokens: 500,
      followUpCount: 0,
    });
  });

  it("passes last week's plan and open blockers to the AI as carry-over", async () => {
    vi.mocked(repo.insertReport).mockResolvedValue(makeReport({ id: "r2" }));
    vi.mocked(repo.findPreviousReport).mockResolvedValue({
      weekStart: "2026-12-07",
      content: makeContent({
        nextWeek: ["Send the launch email"],
        blockers: [{ issue: "No access to Mailchimp", ask: "Please add me as an editor" }],
      }),
    });

    await generateReport(supabase, userId, input, { generate });

    expect(repo.findPreviousReport).toHaveBeenCalledWith(supabase, client.id, "2026-12-14");
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        carryOver: {
          weekStart: "2026-12-07",
          nextWeek: ["Send the launch email"],
          blockers: [{ issue: "No access to Mailchimp", ask: "Please add me as an editor" }],
        },
      }),
    );
  });

  it("throws NOT_FOUND for a missing client without calling the AI", async () => {
    vi.mocked(getClient).mockResolvedValue(null);
    await expect(generateReport(supabase, userId, input, { generate })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(generate).not.toHaveBeenCalled();
    expect(repo.insertReport).not.toHaveBeenCalled();
  });

  it("stores nothing when the AI fails", async () => {
    generate.mockRejectedValue(new AppError("AI_REFUSED", "declined"));
    await expect(generateReport(supabase, userId, input, { generate })).rejects.toMatchObject({
      code: "AI_REFUSED",
    });
    expect(repo.insertReport).not.toHaveBeenCalled();
    expect(repo.insertReportEvent).not.toHaveBeenCalled();
  });
});

describe("regenerateReport", () => {
  it("re-runs with the new tone and overwrites generated and final content", async () => {
    const existing = makeReport({
      tone: "friendly",
      finalContent: makeContent({ summary: "User edit" }),
    });
    const updated = makeReport({ tone: "concise", generatedContent: aiResult.content });
    vi.mocked(repo.findReportById).mockResolvedValue(existing);
    vi.mocked(repo.updateReportRow).mockResolvedValue(updated);

    await expect(
      regenerateReport(supabase, userId, { reportId: existing.id, tone: "concise" }, { generate }),
    ).resolves.toBe(updated);

    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({ rawNotes: existing.rawNotes, tone: "concise", clientName: "Acme" }),
    );
    expect(repo.updateReportRow).toHaveBeenCalledWith(supabase, userId, existing.id, {
      tone: "concise",
      generatedContent: aiResult.content,
      finalContent: aiResult.content,
      model: "claude-opus-5-5",
      generationMs: 3200,
      inputTokens: 1000,
      outputTokens: 500,
    });
    expect(repo.insertReportEvent).toHaveBeenCalledWith(
      supabase,
      userId,
      updated.id,
      "regenerated",
      expect.objectContaining({ tone: "concise", previousTone: "friendly", durationMs: 3200 }),
    );
  });

  it("keeps the existing tone when none is given", async () => {
    vi.mocked(repo.findReportById).mockResolvedValue(makeReport({ tone: "formal" }));
    vi.mocked(repo.updateReportRow).mockResolvedValue(makeReport());
    await regenerateReport(supabase, userId, { reportId: makeReport().id }, { generate });
    expect(generate).toHaveBeenCalledWith(expect.objectContaining({ tone: "formal" }));
  });

  it("throws NOT_FOUND for a missing report", async () => {
    vi.mocked(repo.findReportById).mockResolvedValue(null);
    await expect(
      regenerateReport(supabase, userId, { reportId: makeReport().id }, { generate }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(generate).not.toHaveBeenCalled();
  });
});

describe("updateReportContent", () => {
  it("saves final content and logs which fields changed", async () => {
    const existing = makeReport();
    const content = makeContent({ summary: "Edited", nextWeek: [] });
    const updated = makeReport({ finalContent: content });
    vi.mocked(repo.findReportById).mockResolvedValue(existing);
    vi.mocked(repo.updateReportRow).mockResolvedValue(updated);

    await expect(
      updateReportContent(supabase, userId, { reportId: existing.id, content }),
    ).resolves.toBe(updated);

    expect(repo.updateReportRow).toHaveBeenCalledWith(supabase, userId, existing.id, {
      finalContent: content,
    });
    expect(repo.insertReportEvent).toHaveBeenCalledWith(supabase, userId, updated.id, "edited", {
      changedFieldCount: 2,
      changedFields: ["summary", "nextWeek"],
    });
  });

  it("is a no-op when nothing changed", async () => {
    const existing = makeReport();
    vi.mocked(repo.findReportById).mockResolvedValue(existing);
    await expect(
      updateReportContent(supabase, userId, {
        reportId: existing.id,
        content: existing.finalContent,
      }),
    ).resolves.toBe(existing);
    expect(repo.updateReportRow).not.toHaveBeenCalled();
    expect(repo.insertReportEvent).not.toHaveBeenCalled();
  });
});

describe("markReportCopied", () => {
  it("sets copied_at on first copy and logs format and edited flag", async () => {
    const existing = makeReport({ finalContent: makeContent({ summary: "Edited" }) });
    vi.mocked(repo.findReportById).mockResolvedValue(existing);

    await markReportCopied(supabase, userId, { reportId: existing.id, format: "slack" });

    expect(repo.updateReportRow).toHaveBeenCalledWith(
      supabase,
      userId,
      existing.id,
      { copiedAt: expect.any(String) },
      { onlyIfNotCopied: true },
    );
    expect(repo.insertReportEvent).toHaveBeenCalledWith(supabase, userId, existing.id, "copied", {
      format: "slack",
      edited: true,
    });
  });

  it("keeps the first copy time on later copies but still logs the event", async () => {
    const existing = makeReport({ copiedAt: "2026-12-15T09:00:00Z" });
    vi.mocked(repo.findReportById).mockResolvedValue(existing);

    await markReportCopied(supabase, userId, { reportId: existing.id, format: "email" });

    expect(repo.updateReportRow).not.toHaveBeenCalled();
    expect(repo.insertReportEvent).toHaveBeenCalledWith(supabase, userId, existing.id, "copied", {
      format: "email",
      edited: false,
    });
  });

  it("throws NOT_FOUND for a missing report", async () => {
    vi.mocked(repo.findReportById).mockResolvedValue(null);
    await expect(
      markReportCopied(supabase, userId, { reportId: makeReport().id, format: "email" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("deleteReport", () => {
  it("deletes the report", async () => {
    vi.mocked(repo.deleteReportRow).mockResolvedValue(true);
    await expect(deleteReport(supabase, userId, "r1")).resolves.toBeUndefined();
    expect(repo.deleteReportRow).toHaveBeenCalledWith(supabase, userId, "r1");
  });

  it("throws NOT_FOUND when nothing was deleted", async () => {
    vi.mocked(repo.deleteReportRow).mockResolvedValue(false);
    await expect(deleteReport(supabase, userId, "r1")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
