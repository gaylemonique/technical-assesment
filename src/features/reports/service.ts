import "server-only";

import { getClient } from "@/features/clients/queries";
import { getProject } from "@/features/projects/queries";
import type { Project } from "@/features/projects/schemas";
import { AppError } from "@/lib/action-result";
import {
  generateReportContent,
  type ReportGenerationInput,
  type ReportGenerator,
} from "@/lib/ai/report-generator";
import { suggestStyleRules, type StyleLearner } from "@/lib/ai/style-learner";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import { reportPeriod } from "./dates";
import { changedFields, describeEdits, isContentEdited } from "./diff";
import { commitmentsFrom } from "./follow-ups";
import * as repo from "./repository";
import type {
  GenerateReportInput,
  MarkReportCopiedInput,
  RegenerateReportInput,
  Report,
  StyleSuggestionsResult,
  UpdateReportContentInput,
  WeekDailiesInput,
  WeekDailiesNotes,
} from "./schemas";
import { dailiesToNotes } from "./week-dailies";

/**
 * Report use cases. Callers (server actions) have already validated input and
 * resolved the user. Throw AppError for expected failures.
 *
 * `deps.generate` lets tests swap in a fake so they never call Claude.
 */

export type ReportServiceDeps = { generate?: ReportGenerator; learnStyle?: StyleLearner };

const REPORT_NOT_FOUND = "That report no longer exists.";
const CLIENT_NOT_FOUND = "That client no longer exists.";
const PROJECT_NOT_FOUND = "That project no longer exists. Pick another or none.";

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

/** The project a new report is about; it must belong to the report's client. */
async function requireProject(
  supabase: SupabaseServerClient,
  projectId: string,
  clientId: string,
): Promise<Project> {
  const project = await getProject(supabase, projectId);
  if (!project || project.clientId !== clientId) {
    throw new AppError("NOT_FOUND", PROJECT_NOT_FOUND);
  }
  return project;
}

function projectContext(project: Project | null): ReportGenerationInput["project"] {
  return project ? { title: project.title, description: project.description } : null;
}

/** What the client was told last time about the same work, for the follow-up check. */
async function loadPrevious(
  supabase: SupabaseServerClient,
  report: Pick<Report, "clientId" | "projectId" | "kind" | "weekStart" | "reportDate">,
): Promise<ReportGenerationInput["previous"]> {
  const previous = await repo.findPreviousReport(supabase, report);
  if (!previous) return null;
  return {
    kind: previous.kind,
    reportDate: previous.reportDate,
    commitments: commitmentsFrom(previous.finalContent),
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
  const project = input.projectId
    ? await requireProject(supabase, input.projectId, client.id)
    : null;
  const period = { kind: input.kind, ...reportPeriod(input.kind, input.reportDate) };
  const previous = await loadPrevious(supabase, {
    clientId: client.id,
    projectId: project?.id ?? null,
    ...period,
  });

  const result = await generate({
    rawNotes: input.rawNotes,
    tone: input.tone,
    ...period,
    clientName: client.name,
    contactName: client.contactName,
    styleNotes: client.styleNotes,
    project: projectContext(project),
    previous,
  });

  const report = await repo.insertReport(supabase, userId, {
    clientId: client.id,
    projectId: project?.id ?? null,
    ...period,
    rawNotes: input.rawNotes,
    tone: input.tone,
    content: result.content,
    followUps: result.followUps,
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
    followUps: result.followUps.length,
    kind: input.kind,
    withProject: project !== null,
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
  // The project may have been deleted since; then the report is just the client's.
  const project = existing.projectId ? await getProject(supabase, existing.projectId) : null;
  const previous = await loadPrevious(supabase, existing);

  const result = await generate({
    rawNotes: existing.rawNotes,
    tone,
    kind: existing.kind,
    weekStart: existing.weekStart,
    reportDate: existing.reportDate,
    clientName: client.name,
    contactName: client.contactName,
    styleNotes: client.styleNotes,
    project: projectContext(project),
    previous,
  });

  const report = await repo.updateReportRow(supabase, userId, existing.id, {
    tone,
    generatedContent: result.content,
    finalContent: result.content,
    followUps: result.followUps,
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

/** Recent reports to look through, and how many of the edited ones to show the AI. */
const STYLE_LOOKBACK = 12;
const STYLE_MAX_EDITED = 5;
/** Keeps one very long list from crowding out the other edits. */
const STYLE_TEXT_MAX = 1500;

function clip(text: string): string {
  return text.length > STYLE_TEXT_MAX ? `${text.slice(0, STYLE_TEXT_MAX)}…` : text;
}

/**
 * Suggest style notes for a client from how the user edited recent drafts
 * before sending them. Skips the AI entirely when nothing was edited.
 */
export async function suggestStyleNotes(
  supabase: SupabaseServerClient,
  clientId: string,
  deps: ReportServiceDeps = {},
): Promise<StyleSuggestionsResult> {
  const learnStyle = deps.learnStyle ?? suggestStyleRules;
  const client = await requireClient(supabase, clientId);

  const recent = await repo.findRecentClientReports(supabase, client.id, STYLE_LOOKBACK);
  const edits = recent
    .map((report) => ({
      weekStart: report.weekStart,
      changes: describeEdits(report.generatedContent, report.finalContent).map((change) => ({
        ...change,
        before: clip(change.before),
        after: clip(change.after),
      })),
    }))
    .filter((report) => report.changes.length > 0)
    .slice(0, STYLE_MAX_EDITED);

  if (edits.length === 0) return { suggestions: [], editedReports: 0 };

  const suggestions = await learnStyle({
    clientName: client.name,
    styleNotes: client.styleNotes,
    edits,
  });

  // The prompt says to skip known rules; drop exact repeats in case it doesn't.
  const known = client.styleNotes?.toLowerCase() ?? "";
  return {
    suggestions: suggestions.filter(
      (suggestion) => !known.includes(suggestion.rule.trim().toLowerCase()),
    ),
    editedReports: edits.length,
  };
}

/**
 * A week's daily updates as notes for the weekly report. Reads what was
 * sent (final content), so edits made to a daily carry into the week.
 */
export async function getWeekDailiesNotes(
  supabase: SupabaseServerClient,
  input: WeekDailiesInput,
): Promise<WeekDailiesNotes> {
  // Any day of the week finds the week, as for a weekly report itself.
  const { weekStart } = reportPeriod("weekly", input.weekStart);
  const dailies = await repo.findWeekDailies(supabase, { ...input, weekStart });
  return { days: dailies.length, notes: dailiesToNotes(dailies) };
}
