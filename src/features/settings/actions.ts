"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { ok, toActionError, type ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { DISPLAY_COOKIE, DISPLAY_COOKIE_OPTIONS, serializeDisplay } from "./display";
import { appearanceInputSchema, settingsInputSchema, type Settings } from "./schemas";
import { saveAppearance, saveSettings } from "./service";

/** Mirrors the display preferences for the pre-paint script (see display.ts). */
async function rememberDisplay(settings: Settings): Promise<void> {
  (await cookies()).set(DISPLAY_COOKIE, serializeDisplay(settings), DISPLAY_COOKIE_OPTIONS);
}

export async function updateSettingsAction(input: unknown): Promise<ActionResult<Settings>> {
  try {
    const data = settingsInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const settings = await saveSettings(supabase, userId, data);
    await rememberDisplay(settings);
    revalidatePath("/", "layout");
    return ok(settings);
  } catch (error) {
    return toActionError(error);
  }
}

/**
 * Saves a theme or palette change. No revalidation: the control has already
 * applied it to the page, and nothing rendered on the server depends on it.
 */
export async function updateAppearanceAction(input: unknown): Promise<ActionResult<Settings>> {
  try {
    const data = appearanceInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const settings = await saveAppearance(supabase, userId, data);
    await rememberDisplay(settings);
    return ok(settings);
  } catch (error) {
    return toActionError(error);
  }
}
