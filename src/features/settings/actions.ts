"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { ok, toActionError, type ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { DISPLAY_COOKIE, DISPLAY_COOKIE_OPTIONS, serializeDisplay } from "./display";
import { settingsInputSchema, type Settings } from "./schemas";
import { saveSettings } from "./service";

export async function updateSettingsAction(input: unknown): Promise<ActionResult<Settings>> {
  try {
    const data = settingsInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const settings = await saveSettings(supabase, userId, data);
    // Mirror the display preferences for the pre-paint script (see display.ts).
    (await cookies()).set(DISPLAY_COOKIE, serializeDisplay(settings), DISPLAY_COOKIE_OPTIONS);
    revalidatePath("/", "layout");
    return ok(settings);
  } catch (error) {
    return toActionError(error);
  }
}
