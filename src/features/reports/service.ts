import "server-only";

import { getClient } from "@/features/clients/queries";
import { AppError } from "@/lib/action-result";
import type { CarryOver } from "@/lib/ai/prompts";
import { generateReportContent, type ReportGenerator } from "@/lib/ai/report-generator";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import { changedFields, isContentEdited } from "./diff";
import * as repo from "./repository";
import type {
  GenerateReportInput,
  MarkReportCopiedInput,
  RegenerateReportInput,
  Report,
  UpdateReportContentInput,
} from "./schemas";

/**
 * Report use cases. Callers (server actions) have already validated input and
 * resolved the user. Throw AppError for expected failures.
 *
 * `deps.generate` lets tests swap in a fake so they never call Claude.
 */

export type ReportServiceDeps = { generate?: ReportGenerator };

const REPORT_NOT_FOUND = "That report no longer exists.";
const CLIENT_NOT_FOUND = "That client no longer exists.";

async function requireReport(supabase: SupabaseServerClient, reportId: string): Promise<Report> {
  const report = await repo.findReportById(supabase, reportId);
  if (!report) throw new AppError("NOT_FOUND", REPORT_NOT_FOUND);
  return report;
}

async function requireClient(supabase: SupabaseServerClient, clientId: string) {
  const client = await getClient(supabase, clientId);
  if (!client) throw new AppError("NOT_FOUND", CLIENT_NOT_FOUND);
  return client;
}

/** Last week's plan and blockers for this client, if an earlier report exists. */
async function findCarryOver(
  supabase: SupabaseServerClient,
  clientId: string,
  weekStart: string,
): Promise<CarryOver | null> {
  const previous = await repo.findPreviousReport(supabase, clientId, weekStart);
  if (!previous) return null;
  return {
    weekStart: previous.weekStart,
    nextWeek: previous.content.nextWeek,
    blockers: previous.content.blockers,
  };
}

/** Generate a draft from raw notes with the AI, store it, log a `generated` event. */
export async function generateReport(
  supabase: SupabaseServerClient,
  userId: string,
  input: GenerateReportInput,
  deps: ReportServiceDeps = {},
): Promise<Report> {
  const generate = deps.generate ?? generateReportContent;
  const client = await requireClient(supabase, input.clientId);
  const carryOver = await findCarryOver(supabase, client.id, input.weekStart);

  const result = await generate({
    rawNotes: input.rawNotes,
    tone: input.tone,
    weekStart: input.weekStart,
    clientName: client.name,
    contactName: client.contactName,
    styleNotes: client.styleNotes,
    carryOver,
  });

  const report = await repo.insertReport(supabase, userId, {
    clientId: client.id,
    weekStart: input.weekStart,
    rawNotes: input.rawNotes,
    tone: input.tone,
    content: result.content,
    model: result.model,
    generationMs: result.durationMs,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  });

  await repo.insertReportEvent(supabase, userId, report.id, "generated", {
    durationMs: result.durationMs,
    model: result.model,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    followUpCount: result.content.followUps.length,
  });

  return report;
}

/**
 * Re-run generation for an existing report (optionally new tone), log `regenerated`.
 * Replaces both generated_content and final_content, so earlier edits are discarded.
 */
export async function regenerateReport(
  supabase: SupabaseServerClient,
  userId: string,
  input: RegenerateReportInput,
  deps: ReportServiceDeps = {},
): Promise<Report> {
  const generate = deps.generate ?? generateReportContent;
  const existing = await requireReport(supabase, input.reportId);
  const client = await requireClient(supabase, existing.clientId);
  const tone = input.tone ?? existing.tone;
  const carryOver = await findCarryOver(supabase, client.id, existing.weekStart);

  const result = await generate({
    rawNotes: existing.rawNotes,
    tone,
    weekStart: existing.weekStart,
    clientName: client.name,
    contactName: client.contactName,
    styleNotes: client.styleNotes,
    carryOver,
  });

  const report = await repo.updateReportRow(supabase, userId, existing.id, {
    tone,
    generatedContent: result.content,
    finalContent: result.content,
    model: result.model,
    generationMs: result.durationMs,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
  });
  if (!report) throw new AppError("NOT_FOUND", REPORT_NOT_FOUND);

  await repo.insertReportEvent(supabase, userId, report.id, "regenerated", {
    durationMs: result.durationMs,
    model: result.model,
    inputTokens: result.inputTokens,
    outputTokens: result.outputTokens,
    tone,
    previousTone: existing.tone,
  });

  return report;
}

/**
 * Save the user's edits to final_content, log `edited`. A save with no changes
 * is a no-op so autosave can't inflate the edit count.
 */
export async function updateReportContent(
  supabase: SupabaseServerClient,
  userId: string,
  input: UpdateReportContentInput,
): Promise<Report> {
  const existing = await requireReport(supabase, input.reportId);
  const fields = changedFields(existing.finalContent, input.content);
  if (fields.length === 0) return existing;

  const report = await repo.updateReportRow(supabase, userId, existing.id, {
    finalContent: input.content,
  });
  if (!report) throw new AppError("NOT_FOUND", REPORT_NOT_FOUND);

  await repo.insertReportEvent(supabase, userId, report.id, "edited", {
    changedFieldCount: fields.length,
    changedFields: fields,
  });

  return report;
}

/**
 * Record that the user copied the report out, log `copied` every time.
 * copied_at keeps the FIRST copy time: it marks when the report first went out
 * and doesn't move on re-copies. Each copy is still logged as an event.
 */
export async function markReportCopied(
  supabase: SupabaseServerClient,
  userId: string,
  input: MarkReportCopiedInput,
): Promise<void> {
  const report = await requireReport(supabase, input.reportId);

  if (report.copiedAt === null) {
    await repo.updateReportRow(
      supabase,
      userId,
      report.id,
      { copiedAt: new Date().toISOString() },
      // A concurrent copy may have set it first; that one wins.
      { onlyIfNotCopied: true },
    );
  }

  await repo.insertReportEvent(supabase, userId, report.id, "copied", {
    format: input.format,
    edited: isContentEdited(report.generatedContent, report.finalContent),
  });
}

export async function deleteReport(
  supabase: SupabaseServerClient,
  userId: string,
  reportId: string,
): Promise<void> {
  const deleted = await repo.deleteReportRow(supabase, userId, reportId);
  if (!deleted) throw new AppError("NOT_FOUND", REPORT_NOT_FOUND);
}
