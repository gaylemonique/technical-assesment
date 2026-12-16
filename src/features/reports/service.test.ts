import { beforeEach, describe, expect, it, vi } from "vitest";

import { getClient } from "@/features/clients/queries";
import type { Client } from "@/features/clients/schemas";
import { getProject } from "@/features/projects/queries";
import type { Project } from "@/features/projects/schemas";
import { AppError } from "@/lib/action-result";
import type { ReportGenerationResult } from "@/lib/ai/report-generator";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import { makeContent, makeReport } from "./fixtures.test-utils";
import * as repo from "./repository";
import {
  deleteReport,
  generateReport,
  getWeekDailiesNotes,
  markReportCopied,
  regenerateReport,
  suggestStyleNotes,
  updateReportContent,
} from "./service";

vi.mock("./repository");
vi.mock("@/features/clients/queries");
vi.mock("@/features/projects/queries");
// The real generator would build an Anthropic client; tests always inject a fake.
vi.mock("@/lib/ai/report-generator", () => ({ generateReportContent: vi.fn() }));

const supabase = {} as SupabaseServerClient;
const userId = "33333333-3333-4333-8333-333333333333";

const client: Client = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Acme",
  contactName: "Dana",
  tone: "friendly",
  reportKind: "weekly",
  styleNotes: "No emoji",
  createdAt: "2026-12-01T00:00:00Z",
};

const project: Project = {
  id: "44444444-4444-4444-8444-444444444444",
  clientId: client.id,
  title: "Website redesign",
  description: "New marketing site on Webflow",
  archived: false,
  createdAt: "2026-12-02T00:00:00Z",
};

const aiResult: ReportGenerationResult = {
  content: makeContent({ summary: "Fresh AI summary." }),
  followUps: [],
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
    projectId: null,
    kind: "weekly" as const,
    // Any day in the week: a weekly is stored on its Monday.
    reportDate: "2026-12-16",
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
      kind: "weekly",
      weekStart: "2026-12-14",
      reportDate: "2026-12-14",
      clientName: "Acme",
      contactName: "Dana",
      styleNotes: "No emoji",
      project: null,
      previous: null,
    });
    expect(repo.insertReport).toHaveBeenCalledWith(supabase, userId, {
      clientId: client.id,
      projectId: null,
      kind: "weekly",
      weekStart: "2026-12-14",
      reportDate: "2026-12-14",
      rawNotes: input.rawNotes,
      tone: "formal",
      content: aiResult.content,
      followUps: [],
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
      followUps: 0,
      kind: "weekly",
      withProject: false,
    });
  });

  it("checks the client's previous report and stores the follow-ups", async () => {
    const followUps = [
      { item: "Send the launch email", status: "done" as const, evidence: "sent" },
    ];
    generate.mockResolvedValue({ ...aiResult, followUps });
    vi.mocked(repo.findPreviousReport).mockResolvedValue({
      kind: "weekly",
      reportDate: "2026-12-07",
      finalContent: makeContent({ inProgress: [], blockers: [] }),
    });
    vi.mocked(repo.insertReport).mockResolvedValue(makeReport());

    await generateReport(supabase, userId, input, { generate });

    expect(repo.findPreviousReport).toHaveBeenCalledWith(supabase, {
      clientId: client.id,
      projectId: null,
      kind: "weekly",
      weekStart: "2026-12-14",
      reportDate: "2026-12-14",
    });
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        previous: {
          kind: "weekly",
          reportDate: "2026-12-07",
          commitments: ["Send the launch email"],
        },
      }),
    );
    expect(repo.insertReport).toHaveBeenCalledWith(
      supabase,
      userId,
      expect.objectContaining({ followUps }),
    );
  });

  it("stores a daily on its own day, within that day's week", async () => {
    vi.mocked(repo.insertReport).mockResolvedValue(makeReport());
    await generateReport(supabase, userId, { ...input, kind: "daily" }, { generate });

    const period = { kind: "daily", weekStart: "2026-12-14", reportDate: "2026-12-16" };
    expect(repo.findPreviousReport).toHaveBeenCalledWith(supabase, {
      clientId: client.id,
      projectId: null,
      ...period,
    });
    expect(generate).toHaveBeenCalledWith(expect.objectContaining(period));
    expect(repo.insertReport).toHaveBeenCalledWith(
      supabase,
      userId,
      expect.objectContaining(period),
    );
  });

  it("writes a project report with the project as context and checks that project's last report", async () => {
    vi.mocked(getProject).mockResolvedValue(project);
    vi.mocked(repo.insertReport).mockResolvedValue(makeReport());

    await generateReport(supabase, userId, { ...input, projectId: project.id }, { generate });

    expect(repo.findPreviousReport).toHaveBeenCalledWith(
      supabase,
      expect.objectContaining({ projectId: project.id }),
    );
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({
        project: { title: "Website redesign", description: "New marketing site on Webflow" },
      }),
    );
    expect(repo.insertReport).toHaveBeenCalledWith(
      supabase,
      userId,
      expect.objectContaining({ projectId: project.id }),
    );
  });

  it("refuses a project that belongs to another client, before calling the AI", async () => {
    vi.mocked(getProject).mockResolvedValue({ ...project, clientId: "someone-else" });
    await expect(
      generateReport(supabase, userId, { ...input, projectId: project.id }, { generate }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(generate).not.toHaveBeenCalled();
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
    expect(repo.findPreviousReport).toHaveBeenCalledWith(supabase, existing);
    expect(repo.updateReportRow).toHaveBeenCalledWith(supabase, userId, existing.id, {
      tone: "concise",
      generatedContent: aiResult.content,
      finalContent: aiResult.content,
      followUps: [],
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

describe("suggestStyleNotes", () => {
  const learnStyle = vi.fn();
  const draft = makeContent();
  const sent = makeContent({ summary: "Inbox cleared, launch email drafted." });

  beforeEach(() => {
    learnStyle.mockResolvedValue([
      { rule: "Keep the summary to one sentence.", evidence: "long → short" },
      { rule: "no emoji", evidence: "removed 🎉" },
    ]);
  });

  it("sends only edited reports to the AI and drops rules the client already has", async () => {
    vi.mocked(repo.findRecentClientReports).mockResolvedValue([
      { weekStart: "2026-12-14", generatedContent: draft, finalContent: sent },
      { weekStart: "2026-12-07", generatedContent: draft, finalContent: draft },
    ]);

    const result = await suggestStyleNotes(supabase, client.id, { learnStyle });

    expect(repo.findRecentClientReports).toHaveBeenCalledWith(supabase, client.id, 12);
    expect(learnStyle).toHaveBeenCalledWith({
      clientName: "Acme",
      styleNotes: "No emoji",
      edits: [
        {
          weekStart: "2026-12-14",
          changes: [{ field: "Summary", before: draft.summary, after: sent.summary }],
        },
      ],
    });
    expect(result).toEqual({
      suggestions: [{ rule: "Keep the summary to one sentence.", evidence: "long → short" }],
      editedReports: 1,
    });
  });

  it("skips the AI when no report was edited", async () => {
    vi.mocked(repo.findRecentClientReports).mockResolvedValue([
      { weekStart: "2026-12-14", generatedContent: draft, finalContent: draft },
    ]);
    await expect(suggestStyleNotes(supabase, client.id, { learnStyle })).resolves.toEqual({
      suggestions: [],
      editedReports: 0,
    });
    expect(learnStyle).not.toHaveBeenCalled();
  });

  it("clips very long fields", async () => {
    const long = makeContent({ summary: "x".repeat(1200) });
    vi.mocked(repo.findRecentClientReports).mockResolvedValue([
      {
        weekStart: "2026-12-14",
        generatedContent: makeContent({ accomplishments: Array(20).fill("y".repeat(400)) }),
        finalContent: long,
      },
    ]);
    await suggestStyleNotes(supabase, client.id, { learnStyle });
    const { edits } = learnStyle.mock.calls[0][0];
    for (const change of edits[0].changes) {
      expect(change.before.length).toBeLessThanOrEqual(1501);
    }
  });

  it("throws NOT_FOUND for a missing client", async () => {
    vi.mocked(getClient).mockResolvedValue(null);
    await expect(suggestStyleNotes(supabase, client.id, { learnStyle })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(learnStyle).not.toHaveBeenCalled();
  });
});

describe("getWeekDailiesNotes", () => {
  it("reads the week (from any day in it) for the same client and project", async () => {
    vi.mocked(repo.findWeekDailies).mockResolvedValue([
      { reportDate: "2026-12-15", content: makeContent({ accomplishments: ["Shipped it"] }) },
    ]);

    const result = await getWeekDailiesNotes(supabase, {
      clientId: client.id,
      projectId: project.id,
      weekStart: "2026-12-17",
    });

    expect(repo.findWeekDailies).toHaveBeenCalledWith(supabase, {
      clientId: client.id,
      projectId: project.id,
      weekStart: "2026-12-14",
    });
    expect(result.days).toBe(1);
    expect(result.notes).toContain("- Shipped it");
  });

  it("returns no days when the week has none", async () => {
    vi.mocked(repo.findWeekDailies).mockResolvedValue([]);
    await expect(
      getWeekDailiesNotes(supabase, {
        clientId: client.id,
        projectId: null,
        weekStart: "2026-12-14",
      }),
    ).resolves.toEqual({ days: 0, notes: "" });
  });
});
