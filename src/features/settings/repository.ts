import "server-only";

import type { TableInsert, TableRow } from "@/lib/supabase/database.types";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import {
  DEFAULT_SETTINGS,
  type AppearanceInput,
  type Settings,
  type SettingsInput,
} from "./schemas";

export function toSettings(row: TableRow<"user_settings">): Settings {
  return {
    displayName: row.display_name,
    signOff: row.sign_off,
    theme: row.theme,
    palette: row.palette,
    textSize: row.text_size,
    density: row.density,
    reduceMotion: row.reduce_motion,
  };
}

/** Blank text means "use the default", stored as null. */
export function toSettingsColumns(
  userId: string,
  input: SettingsInput,
): TableInsert<"user_settings"> {
  return {
    user_id: userId,
    display_name: input.displayName.trim() || null,
    sign_off: input.signOff.trim() || null,
    text_size: input.textSize,
    density: input.density,
    reduce_motion: input.reduceMotion,
  };
}

/** PostgREST "table not in schema cache" and Postgres "undefined_table". */
const MISSING_TABLE_CODES = new Set(["PGRST205", "42P01"]);

/** The user's settings, or the defaults if they never saved any. RLS scopes the read. */
export async function findSettings(supabase: SupabaseServerClient): Promise<Settings> {
  const { data, error } = await supabase.from("user_settings").select("*").maybeSingle();
  if (error) {
    // Before the user_settings migration is applied, every page that reads
    // settings would fail; fall back to the defaults instead (saving still errors).
    if (error.code && MISSING_TABLE_CODES.has(error.code)) {
      console.warn("[settings] user_settings table missing; apply the migration. Using defaults.");
      return DEFAULT_SETTINGS;
    }
    throw new Error(`[settings] find failed: ${error.message}`, { cause: error });
  }
  return data ? toSettings(data) : DEFAULT_SETTINGS;
}

export async function upsertSettings(
  supabase: SupabaseServerClient,
  userId: string,
  input: SettingsInput,
): Promise<Settings> {
  const { data, error } = await supabase
    .from("user_settings")
    .upsert(toSettingsColumns(userId, input), { onConflict: "user_id" })
    .select("*")
    .single();
  if (error) throw new Error(`[settings] save failed: ${error.message}`, { cause: error });
  return toSettings(data);
}

/**
 * Saves only the theme and/or palette. An upsert updates just the columns it
 * sends, so the rest of the user's settings stay as they are (or take the
 * defaults on a first save).
 */
export async function upsertAppearance(
  supabase: SupabaseServerClient,
  userId: string,
  input: AppearanceInput,
): Promise<Settings> {
  const { data, error } = await supabase
    .from("user_settings")
    .upsert(
      {
        user_id: userId,
        ...(input.theme && { theme: input.theme }),
        ...(input.palette && { palette: input.palette }),
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();
  if (error)
    throw new Error(`[settings] appearance save failed: ${error.message}`, { cause: error });
  return toSettings(data);
}
