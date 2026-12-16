import "server-only";

import type { Json, TableRow } from "@/lib/supabase/database.types";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import {
  followUpsSchema,
  reportContentSchema,
  type FollowUp,
  type Report,
  type ReportContent,
  type ReportKind,
  type ReportSummary,
  type ReportTone,
} from "./schemas";
import type { ReportStatsRow } from "./stats";

/** Rows include the client's name and the project's title through their foreign keys. */
const REPORT_COLUMNS = "*, clients(name), projects(title)";

type ReportRow = TableRow<"reports"> & {
  clients: { name: string } | null;
  projects: { title: string } | null;
};

export type ReportEventType = TableRow<"report_events">["type"];

type PostgrestErrorLike = { message: string };

function dbError(operation: string, error: PostgrestErrorLike): Error {
  return new Error(`[reports] ${operation} failed: ${error.message}`, { cause: error });
}

/** jsonb is untrusted at the type level; validate it into the domain shape. */
export function parseContent(value: Json): ReportContent {
  return reportContentSchema.parse(value);
}

/**
 * Follow-ups are advisory, so a malformed value degrades to "none" instead of
 * making the whole report unreadable.
 */
export function parseFollowUps(value: Json): FollowUp[] {
  const parsed = followUpsSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

export function toReport(row: ReportRow): Report {
  return {
    id: row.id,
    clientId: row.client_id,
    clientName: row.clients?.name ?? "",
    projectId: row.project_id,
    projectTitle: row.projects?.title ?? null,
    kind: row.kind,
    weekStart: row.week_start,
    reportDate: row.report_date,
    rawNotes: row.raw_notes,
    tone: row.tone,
    generatedContent: parseContent(row.generated_content),
    finalContent: parseContent(row.final_content),
    followUps: parseFollowUps(row.follow_ups),
    model: row.model,
    generationMs: row.generation_ms,
    copiedAt: row.copied_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** A blank subject keeps one malformed row from breaking the whole list. */
function subjectOf(value: Json): string {
  const parsed = reportContentSchema.shape.subject.safeParse(
    value && typeof value === "object" && !Array.isArray(value) ? value.subject : undefined,
  );
  return parsed.success ? parsed.data : "";
}

export async function findReportSummaries(
  supabase: SupabaseServerClient,
  limit: number,
): Promise<ReportSummary[]> {
  const { data, error } = await supabase
    .from("reports")
    .select(
      "id, client_id, project_id, kind, week_start, report_date, created_at, copied_at, final_content, clients(name), projects(title)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw dbError("list", error);

  return data.map((row) => ({
    id: row.id,
    clientId: row.client_id,
    clientName: row.clients?.name ?? "",
    projectId: row.project_id,
    projectTitle: row.projects?.title ?? null,
    kind: row.kind,
    weekStart: row.week_start,
    reportDate: row.report_date,
    createdAt: row.created_at,
    copiedAt: row.copied_at,
    subject: subjectOf(row.final_content),
  }));
}

export async function findReportById(
  supabase: SupabaseServerClient,
  reportId: string,
): Promise<Report | null> {
  const { data, error } = await supabase
    .from("reports")
    .select(REPORT_COLUMNS)
    .eq("id", reportId)
    .maybeSingle();
  if (error) throw dbError("get", error);
  return data ? toReport(data) : null;
}

export type PreviousReport = {
  kind: ReportKind;
  reportDate: string;
  finalContent: ReportContent;
};

/**
 * What the client was last told before this report, about the same work: the
 * same project, or (for a report without one) the client's other reports
 * without one. A weekly looks back to the previous weekly. A daily looks back
 * to the latest earlier daily, or a weekly from an earlier week (a weekly for
 * the same week is written after the dailies, so it isn't "before" them).
 */
export async function findPreviousReport(
  supabase: SupabaseServerClient,
  report: {
    clientId: string;
    projectId: string | null;
    kind: ReportKind;
    weekStart: string;
    reportDate: string;
  },
): Promise<PreviousReport | null> {
  let query = supabase
    .from("reports")
    .select("kind, report_date, final_content")
    .eq("client_id", report.clientId)
    .lt("report_date", report.reportDate);
  query = report.projectId
    ? query.eq("project_id", report.projectId)
    : query.is("project_id", null);
  query =
    report.kind === "weekly"
      ? query.eq("kind", "weekly")
      : query.or(`kind.eq.daily,week_start.lt.${report.weekStart}`);

  const { data, error } = await query
    .order("report_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw dbError("previous", error);
  if (!data) return null;
  const content = reportContentSchema.safeParse(data.final_content);
  return content.success
    ? { kind: data.kind, reportDate: data.report_date, finalContent: content.data }
    : null;
}

/**
 * One week's daily updates for a client, about the same project (or none),
 * oldest first. Malformed content is skipped rather than failing the list.
 */
export async function findWeekDailies(
  supabase: SupabaseServerClient,
  week: { clientId: string; projectId: string | null; weekStart: string },
): Promise<{ reportDate: string; content: ReportContent }[]> {
  let query = supabase
    .from("reports")
    .select("report_date, final_content")
    .eq("client_id", week.clientId)
    .eq("kind", "daily")
    .eq("week_start", week.weekStart);
  query = week.projectId ? query.eq("project_id", week.projectId) : query.is("project_id", null);

  const { data, error } = await query
    .order("report_date", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw dbError("week dailies", error);
  return data.flatMap((row) => {
    const content = reportContentSchema.safeParse(row.final_content);
    return content.success ? [{ reportDate: row.report_date, content: content.data }] : [];
  });
}

export type ReportVersions = {
  weekStart: string;
  generatedContent: ReportContent;
  finalContent: ReportContent;
};

/** The client's latest reports, newest first, with the AI draft and what was sent. */
export async function findRecentClientReports(
  supabase: SupabaseServerClient,
  clientId: string,
  limit: number,
): Promise<ReportVersions[]> {
  const { data, error } = await supabase
    .from("reports")
    .select("week_start, generated_content, final_content")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw dbError("recent for client", error);
  return data.map((row) => ({
    weekStart: row.week_start,
    generatedContent: parseContent(row.generated_content),
    finalContent: parseContent(row.final_content),
  }));
}

export type NewReport = {
  clientId: string;
  projectId: string | null;
  kind: ReportKind;
  weekStart: string;
  reportDate: string;
  rawNotes: string;
  tone: ReportTone;
  content: ReportContent;
  followUps: FollowUp[];
  model: string;
  generationMs: number;
  inputTokens: number;
  outputTokens: number;
};

export async function insertReport(
  supabase: SupabaseServerClient,
  userId: string,
  report: NewReport,
): Promise<Report> {
  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: userId,
      client_id: report.clientId,
      project_id: report.projectId,
      kind: report.kind,
      week_start: report.weekStart,
      report_date: report.reportDate,
      raw_notes: report.rawNotes,
      tone: report.tone,
      generated_content: report.content,
      final_content: report.content,
      follow_ups: report.followUps,
      model: report.model,
      generation_ms: report.generationMs,
      input_tokens: report.inputTokens,
      output_tokens: report.outputTokens,
    })
    .select(REPORT_COLUMNS)
    .single();
  if (error) throw dbError("insert", error);
  return toReport(data);
}

export type ReportPatch = {
  tone?: ReportTone;
  generatedContent?: ReportContent;
  finalContent?: ReportContent;
  followUps?: FollowUp[];
  model?: string;
  generationMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  copiedAt?: string;
};

/**
 * Null when the report doesn't exist or isn't the user's. With `onlyIfNotCopied`
 * the update applies only while copied_at is still null (keeps the first copy time).
 */
export async function updateReportRow(
  supabase: SupabaseServerClient,
  userId: string,
  reportId: string,
  patch: ReportPatch,
  options: { onlyIfNotCopied?: boolean } = {},
): Promise<Report | null> {
  let query = supabase
    .from("reports")
    .update({
      tone: patch.tone,
      generated_content: patch.generatedContent,
      final_content: patch.finalContent,
      follow_ups: patch.followUps,
      model: patch.model,
      generation_ms: patch.generationMs,
      input_tokens: patch.inputTokens,
      output_tokens: patch.outputTokens,
      copied_at: patch.copiedAt,
    })
    .eq("id", reportId)
    .eq("user_id", userId);
  if (options.onlyIfNotCopied) query = query.is("copied_at", null);

  const { data, error } = await query.select(REPORT_COLUMNS).maybeSingle();
  if (error) throw dbError("update", error);
  return data ? toReport(data) : null;
}

/** Returns whether a row was deleted. Events go with it (on delete cascade). */
export async function deleteReportRow(
  supabase: SupabaseServerClient,
  userId: string,
  reportId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("reports")
    .delete()
    .eq("id", reportId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw dbError("delete", error);
  return data.length > 0;
}

export async function insertReportEvent(
  supabase: SupabaseServerClient,
  userId: string,
  reportId: string,
  type: ReportEventType,
  metadata: { [key: string]: Json | undefined },
): Promise<void> {
  const { error } = await supabase
    .from("report_events")
    .insert({ user_id: userId, report_id: reportId, type, metadata });
  if (error) throw dbError(`log ${type} event`, error);
}

/** Bounded: Insights is an MVP dashboard, aggregated in TypeScript. */
export const STATS_ROW_LIMIT = 1000;

export async function findReportStatsRows(
  supabase: SupabaseServerClient,
): Promise<{ rows: ReportStatsRow[]; total: number }> {
  const { data, error, count } = await supabase
    .from("reports")
    .select("generation_ms, copied_at, generated_content, final_content", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(STATS_ROW_LIMIT);
  if (error) throw dbError("stats", error);

  const rows = data.map((row) => ({
    generationMs: row.generation_ms,
    copiedAt: row.copied_at,
    generatedContent: parseContent(row.generated_content),
    finalContent: parseContent(row.final_content),
  }));
  return { rows, total: count ?? rows.length };
}

export async function countReportEvents(
  supabase: SupabaseServerClient,
  type: ReportEventType,
): Promise<number> {
  const { count, error } = await supabase
    .from("report_events")
    .select("id", { count: "exact", head: true })
    .eq("type", type);
  if (error) throw dbError(`count ${type} events`, error);
  return count ?? 0;
}
