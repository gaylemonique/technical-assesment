import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import { findSettings } from "./repository";
import type { Settings } from "./schemas";

/** The user's settings, falling back to the defaults. */
export async function getSettings(supabase: SupabaseServerClient): Promise<Settings> {
  return findSettings(supabase);
}
