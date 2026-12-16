"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { ok, toActionError, type ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  generateReportInputSchema,
  markReportCopiedInputSchema,
  regenerateReportInputSchema,
  suggestStyleNotesInputSchema,
  updateReportContentInputSchema,
  weekDailiesInputSchema,
  type Report,
  type StyleSuggestionsResult,
  type WeekDailiesNotes,
} from "./schemas";
import * as reports from "./service";

/*
 * Server actions are the only entry point the UI uses for writes. Each one:
 * validates untrusted input → resolves the user → calls the service →
 * returns an ActionResult (never throws to the client).
 */

export async function generateReportAction(input: unknown): Promise<ActionResult<Report>> {
  try {
    const data = generateReportInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const report = await reports.generateReport(supabase, userId, data);
    revalidatePath("/reports");
    revalidatePath("/insights");
    return ok(report);
  } catch (error) {
    return toActionError(error);
  }
}

export async function regenerateReportAction(input: unknown): Promise<ActionResult<Report>> {
  try {
    const data = regenerateReportInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const report = await reports.regenerateReport(supabase, userId, data);
    revalidatePath(`/reports/${report.id}`);
    revalidatePath("/insights");
    return ok(report);
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateReportContentAction(input: unknown): Promise<ActionResult<Report>> {
  try {
    const data = updateReportContentInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const report = await reports.updateReportContent(supabase, userId, data);
    revalidatePath("/reports");
    return ok(report);
  } catch (error) {
    return toActionError(error);
  }
}

export async function markReportCopiedAction(input: unknown): Promise<ActionResult> {
  try {
    const data = markReportCopiedInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    await reports.markReportCopied(supabase, userId, data);
    revalidatePath("/insights");
    return ok(undefined);
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteReportAction(reportId: unknown): Promise<ActionResult> {
  try {
    const id = z.uuid().parse(reportId);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    await reports.deleteReport(supabase, userId, id);
    revalidatePath("/reports");
    revalidatePath("/insights");
    return ok(undefined);
  } catch (error) {
    return toActionError(error);
  }
}

/** Read-only: fills the weekly report's notes from that week's dailies. */
export async function getWeekDailiesNotesAction(
  input: unknown,
): Promise<ActionResult<WeekDailiesNotes>> {
  try {
    const data = weekDailiesInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    await requireUserId(supabase);
    return ok(await reports.getWeekDailiesNotes(supabase, data));
  } catch (error) {
    return toActionError(error);
  }
}

/** Read-only: suggestions are applied through updateClientAction once the user picks them. */
export async function suggestStyleNotesAction(
  input: unknown,
): Promise<ActionResult<StyleSuggestionsResult>> {
  try {
    const { clientId } = suggestStyleNotesInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    await requireUserId(supabase);
    return ok(await reports.suggestStyleNotes(supabase, clientId));
  } catch (error) {
    return toActionError(error);
  }
}
