import { describe, expect, it, vi } from "vitest";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import { insertProject, toProject, updateProjectRow } from "./repository";

vi.mock("server-only", () => ({}));

/** Minimal PostgREST query-builder stand-in: every method chains, awaiting yields `result`. */
function fakeSupabase(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "single", "maybeSingle", "insert", "update", "eq"]) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (resolve: (value: unknown) => unknown) => resolve(result);
  return { client: { from: vi.fn(() => builder) } as unknown as SupabaseServerClient, builder };
}

const userId = "33333333-3333-4333-8333-333333333333";
const row = {
  id: "44444444-4444-4444-8444-444444444444",
  user_id: userId,
  client_id: "22222222-2222-4222-8222-222222222222",
  title: "Website redesign",
  description: null,
  archived_at: "2026-12-10T00:00:00Z",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-10T00:00:00Z",
};

describe("toProject", () => {
  it("maps the row and turns archived_at into a flag", () => {
    expect(toProject(row)).toEqual({
      id: row.id,
      clientId: row.client_id,
      title: "Website redesign",
      description: null,
      archived: true,
      createdAt: "2026-12-01T00:00:00Z",
    });
    expect(toProject({ ...row, archived_at: null }).archived).toBe(false);
  });
});

describe("insertProject", () => {
  it("maps a duplicate title to CONFLICT", async () => {
    const { client } = fakeSupabase({ data: null, error: { code: "23505", message: "dup" } });
    await expect(
      insertProject(client, userId, { clientId: row.client_id, title: "X", description: null }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("maps another user's client (RLS) to NOT_FOUND", async () => {
    const { client } = fakeSupabase({ data: null, error: { code: "42501", message: "rls" } });
    await expect(
      insertProject(client, userId, { clientId: row.client_id, title: "X", description: null }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("updateProjectRow", () => {
  it("archives by stamping archived_at and leaves the title alone", async () => {
    const { client, builder } = fakeSupabase({ data: row, error: null });
    await updateProjectRow(client, userId, row.id, { archived: true });
    const patch = vi.mocked(builder.update as (value: unknown) => unknown).mock.calls[0][0];
    expect(patch).toMatchObject({ title: undefined, archived_at: expect.any(String) });
  });

  it("restores by clearing archived_at", async () => {
    const { client, builder } = fakeSupabase({ data: { ...row, archived_at: null }, error: null });
    const project = await updateProjectRow(client, userId, row.id, { archived: false });
    expect(vi.mocked(builder.update as (value: unknown) => unknown).mock.calls[0][0]).toMatchObject(
      { archived_at: null },
    );
    expect(project?.archived).toBe(false);
  });

  it("returns null when the project isn't the user's", async () => {
    const { client } = fakeSupabase({ data: null, error: null });
    await expect(updateProjectRow(client, userId, row.id, { title: "Y" })).resolves.toBeNull();
  });
});
