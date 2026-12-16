import { describe, expect, it } from "vitest";

import { makeContent } from "./fixtures.test-utils";
import { toReport } from "./repository";

const baseRow = {
  id: "11111111-1111-4111-8111-111111111111",
  user_id: "33333333-3333-4333-8333-333333333333",
  client_id: "22222222-2222-4222-8222-222222222222",
  kind: "weekly" as const,
  week_start: "2026-12-14",
  report_date: "2026-12-14",
  raw_notes: "notes",
  tone: "formal" as const,
  generated_content: makeContent(),
  final_content: makeContent({ summary: "Edited" }),
  follow_ups: [{ item: "Send the launch email", status: "done", evidence: "launch email sent" }],
  model: "claude-opus-5-5",
  generation_ms: 4000,
  input_tokens: 10,
  output_tokens: 20,
  copied_at: null,
  created_at: "2026-12-16T10:00:00Z",
  updated_at: "2026-12-16T11:00:00Z",
  project_id: null,
  clients: { name: "Acme" },
  projects: null,
};

describe("toReport", () => {
  it("maps snake_case columns and parses jsonb content", () => {
    expect(toReport(baseRow)).toEqual({
      id: baseRow.id,
      clientId: baseRow.client_id,
      clientName: "Acme",
      projectId: null,
      projectTitle: null,
      kind: "weekly",
      weekStart: "2026-12-14",
      reportDate: "2026-12-14",
      rawNotes: "notes",
      tone: "formal",
      generatedContent: makeContent(),
      finalContent: makeContent({ summary: "Edited" }),
      followUps: [{ item: "Send the launch email", status: "done", evidence: "launch email sent" }],
      model: "claude-opus-5-5",
      generationMs: 4000,
      copiedAt: null,
      createdAt: "2026-12-16T10:00:00Z",
      updatedAt: "2026-12-16T11:00:00Z",
    });
  });

  it("treats malformed follow-ups as none rather than failing the report", () => {
    expect(
      toReport({ ...baseRow, follow_ups: [{ item: "x", status: "maybe" }] }).followUps,
    ).toEqual([]);
  });

  it("rejects malformed content instead of passing it to the UI", () => {
    expect(() => toReport({ ...baseRow, final_content: { subject: "" } })).toThrow();
  });
});
