import "server-only";

import type { Json, TableRow } from "@/lib/supabase/database.types";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import {
  reportContentSchema,
  type Report,
  type ReportContent,
  type ReportSummary,
  type ReportTone,
} from "./schemas";
import type { ReportStatsRow } from "./stats";

/** Rows include the owning client's name through the reports → clients foreign key. */
const REPORT_COLUMNS = "*, clients(name)";

type ReportRow = TableRow<"reports"> & { clients: { name: string } | null };

export type ReportEventType = TableRow<"report_events">["type"];

type PostgrestErrorLike = { message: string };

function dbError(operation: string, error: PostgrestErrorLike): Error {
  return new Error(`[reports] ${operation} failed: ${error.message}`, { cause: error });
}

/**
 * jsonb is untrusted at the type level; validate it into the domain shape.
 * Reports saved before carry-over existed have no followUps, so default it.
 */
export function parseContent(value: Json): ReportContent {
  const withDefaults =
    value && typeof value === "object" && !Array.isArray(value) && !("followUps" in value)
      ? { ...value, followUps: [] }
      : value;
  return reportContentSchema.parse(withDefaults);
}

export function toReport(row: ReportRow): Report {
  return {
    id: row.id,
    clientId: row.client_id,
    clientName: row.clients?.name ?? "",
    weekStart: row.week_start,
    rawNotes: row.raw_notes,
    tone: row.tone,
    generatedContent: parseContent(row.generated_content),
    finalContent: parseContent(row.final_content),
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
    .select("id, client_id, week_start, created_at, copied_at, final_content, clients(name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw dbError("list", error);

  return data.map((row) => ({
    id: row.id,
    clientId: row.client_id,
    clientName: row.clients?.name ?? "",
    weekStart: row.week_start,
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

export type PreviousReport = { weekStart: string; content: ReportContent };

/**
 * The client's most recent report for an earlier week: the source of the
 * commitments this week's report follows up on. Uses final_content, because
 * that is what the client actually received.
 */
export async function findPreviousReport(
  supabase: SupabaseServerClient,
  clientId: string,
  beforeWeekStart: string,
): Promise<PreviousReport | null> {
  const { data, error } = await supabase
    .from("reports")
    .select("week_start, final_content")
    .eq("client_id", clientId)
    .lt("week_start", beforeWeekStart)
    .order("week_start", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw dbError("find previous", error);
  return data ? { weekStart: data.week_start, content: parseContent(data.final_content) } : null;
}

export type NewReport = {
  clientId: string;
  weekStart: string;
  rawNotes: string;
  tone: ReportTone;
  content: ReportContent;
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
      week_start: report.weekStart,
      raw_notes: report.rawNotes,
      tone: report.tone,
      generated_content: report.content,
      final_content: report.content,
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
