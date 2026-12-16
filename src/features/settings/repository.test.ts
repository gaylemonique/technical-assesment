import { describe, expect, it, vi } from "vitest";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import {
  findSettings,
  toSettings,
  toSettingsColumns,
  upsertSettings,
  upsertAppearance,
} from "./repository";
import { DEFAULT_SETTINGS } from "./schemas";

vi.mock("server-only", () => ({}));

/** Minimal PostgREST query-builder stand-in: every method chains, awaiting yields `result`. */
function fakeSupabase(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "single", "maybeSingle", "upsert"]) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (resolve: (value: unknown) => unknown) => resolve(result);
  return { client: { from: vi.fn(() => builder) } as unknown as SupabaseServerClient, builder };
}

const userId = "33333333-3333-4333-8333-333333333333";
const row = {
  user_id: userId,
  display_name: "Sam Rivera",
  sign_off: "Thanks",
  theme: "dark" as const,
  palette: "ocean" as const,
  text_size: "large" as const,
  density: "comfortable" as const,
  reduce_motion: true,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-02T00:00:00Z",
};

describe("settings mapping", () => {
  it("maps a row to the domain type", () => {
    expect(toSettings(row)).toEqual({
      displayName: "Sam Rivera",
      signOff: "Thanks",
      theme: "dark",
      palette: "ocean",
      textSize: "large",
      density: "comfortable",
      reduceMotion: true,
    });
  });

  it("stores blank name and sign-off as null (use the defaults)", () => {
    const columns = toSettingsColumns(userId, {
      displayName: "  ",
      signOff: "",
      textSize: "standard",
      density: "compact",
      reduceMotion: false,
    });
    expect(columns).toMatchObject({ user_id: userId, display_name: null, sign_off: null });
  });

  it("leaves the theme out of a settings-form save, so the header toggle keeps it", () => {
    const columns = toSettingsColumns(userId, {
      displayName: "Sam",
      signOff: "Thanks",
      textSize: "standard",
      density: "compact",
      reduceMotion: false,
    });
    expect(columns).not.toHaveProperty("theme");
  });
});

describe("findSettings", () => {
  it("returns the defaults when the user never saved any", async () => {
    const { client } = fakeSupabase({ data: null, error: null });
    await expect(findSettings(client)).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it("falls back to the defaults while the migration isn't applied", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { client } = fakeSupabase({
      data: null,
      error: { code: "PGRST205", message: "missing" },
    });
    await expect(findSettings(client)).resolves.toEqual(DEFAULT_SETTINGS);
    warn.mockRestore();
  });

  it("throws on any other database error", async () => {
    const { client } = fakeSupabase({ data: null, error: { code: "42501", message: "denied" } });
    await expect(findSettings(client)).rejects.toThrow(/find failed/);
  });
});

describe("upsertSettings", () => {
  it("upserts one row per user and returns the saved settings", async () => {
    const { client, builder } = fakeSupabase({ data: row, error: null });
    const saved = await upsertSettings(client, userId, {
      displayName: "Sam Rivera",
      signOff: "Thanks",
      textSize: "large",
      density: "comfortable",
      reduceMotion: true,
    });
    expect(builder.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: userId }), {
      onConflict: "user_id",
    });
    expect(saved.displayName).toBe("Sam Rivera");
  });
});

describe("upsertAppearance", () => {
  it("saves only the theme when the toggle changes it", async () => {
    const { client, builder } = fakeSupabase({ data: row, error: null });
    const saved = await upsertAppearance(client, userId, { theme: "dark" });
    expect(builder.upsert).toHaveBeenCalledWith(
      { user_id: userId, theme: "dark" },
      { onConflict: "user_id" },
    );
    expect(saved.theme).toBe("dark");
  });

  it("saves only the palette when the picker changes it", async () => {
    const { client, builder } = fakeSupabase({ data: row, error: null });
    await upsertAppearance(client, userId, { palette: "ocean" });
    expect(builder.upsert).toHaveBeenCalledWith(
      { user_id: userId, palette: "ocean" },
      { onConflict: "user_id" },
    );
  });

  it("throws when the save fails", async () => {
    const { client } = fakeSupabase({ data: null, error: { code: "42501", message: "denied" } });
    await expect(upsertAppearance(client, userId, { theme: "light" })).rejects.toThrow(
      /appearance save failed/,
    );
  });
});
