import { describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/action-result";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import { insertClient, toClient } from "./repository";

/** Minimal PostgREST query-builder stand-in: every method chains, awaiting yields `result`. */
function fakeSupabase(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  for (const method of ["insert", "select", "single", "eq", "update", "delete", "order"]) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (resolve: (value: unknown) => unknown) => resolve(result);
  return { from: vi.fn(() => builder) } as unknown as SupabaseServerClient;
}

const row = {
  id: "22222222-2222-4222-8222-222222222222",
  user_id: "33333333-3333-4333-8333-333333333333",
  name: "Acme",
  contact_name: null,
  tone: "concise" as const,
  report_kind: "daily" as const,
  style_notes: "Short please",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-02T00:00:00Z",
};
const input = {
  name: "Acme",
  contactName: null,
  tone: "concise" as const,
  reportKind: "daily" as const,
  styleNotes: null,
};

describe("toClient", () => {
  it("maps snake_case rows to the domain type", () => {
    expect(toClient(row)).toEqual({
      id: row.id,
      name: "Acme",
      contactName: null,
      tone: "concise",
      reportKind: "daily",
      styleNotes: "Short please",
      createdAt: "2026-12-01T00:00:00Z",
    });
  });
});

describe("insertClient", () => {
  it("returns the mapped row", async () => {
    const supabase = fakeSupabase({ data: row, error: null });
    await expect(insertClient(supabase, row.user_id, input)).resolves.toEqual(toClient(row));
  });

  it("maps a unique violation to CONFLICT", async () => {
    const supabase = fakeSupabase({
      data: null,
      error: { code: "23505", message: "duplicate key value violates unique constraint" },
    });
    const error = await insertClient(supabase, row.user_id, input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      code: "CONFLICT",
      message: "You already have a client with that name.",
    });
  });

  it("surfaces other database errors as unexpected", async () => {
    const supabase = fakeSupabase({ data: null, error: { code: "42501", message: "denied" } });
    const error = await insertClient(supabase, row.user_id, input).catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(AppError);
    expect((error as Error).message).toContain("denied");
  });
});
