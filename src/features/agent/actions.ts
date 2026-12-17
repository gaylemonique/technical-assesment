"use server";

import { ok, toActionError, type ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { prepareWeekInputSchema, type WeekPlan } from "./schemas";
import * as agent from "./service";

/** Read-only: the plan only fills the form; the report is saved when the VA generates it. */
export async function prepareWeekAction(input: unknown): Promise<ActionResult<WeekPlan>> {
  try {
    const data = prepareWeekInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    await requireUserId(supabase);
    return ok(await agent.prepareWeekPlan(supabase, data));
  } catch (error) {
    return toActionError(error);
  }
}
