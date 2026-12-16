import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import { upsertSettings } from "./repository";
import type { Settings, SettingsInput } from "./schemas";

/** One row per user, created on first save and updated after that. */
export async function saveSettings(
  supabase: SupabaseServerClient,
  userId: string,
  input: SettingsInput,
): Promise<Settings> {
  return upsertSettings(supabase, userId, input);
}
