import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import { upsertAppearance, upsertSettings } from "./repository";
import type { AppearanceInput, Settings, SettingsInput } from "./schemas";

/** One row per user, created on first save and updated after that. */
export async function saveSettings(
  supabase: SupabaseServerClient,
  userId: string,
  input: SettingsInput,
): Promise<Settings> {
  return upsertSettings(supabase, userId, input);
}

/** The theme toggle and palette picker; leaves every other setting alone. */
export async function saveAppearance(
  supabase: SupabaseServerClient,
  userId: string,
  input: AppearanceInput,
): Promise<Settings> {
  return upsertAppearance(supabase, userId, input);
}
