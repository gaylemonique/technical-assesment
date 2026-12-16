import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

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
 * CONTRACT STUBS: implemented by the backend workstream.
 */

/** Generate a draft from raw notes with the AI, store it, log a `generated` event. */
export async function generateReport(
  _supabase: SupabaseServerClient,
  _userId: string,
  _input: GenerateReportInput,
): Promise<Report> {
  throw new Error("Not implemented: generateReport");
}

/** Re-run generation for an existing report (optionally new tone), log `regenerated`. */
export async function regenerateReport(
  _supabase: SupabaseServerClient,
  _userId: string,
  _input: RegenerateReportInput,
): Promise<Report> {
  throw new Error("Not implemented: regenerateReport");
}

/** Save the user's edits to final_content, log `edited`. */
export async function updateReportContent(
  _supabase: SupabaseServerClient,
  _userId: string,
  _input: UpdateReportContentInput,
): Promise<Report> {
  throw new Error("Not implemented: updateReportContent");
}

/** Record that the user copied the report out, set copied_at, log `copied`. */
export async function markReportCopied(
  _supabase: SupabaseServerClient,
  _userId: string,
  _input: MarkReportCopiedInput,
): Promise<void> {
  throw new Error("Not implemented: markReportCopied");
}

export async function deleteReport(
  _supabase: SupabaseServerClient,
  _userId: string,
  _reportId: string,
): Promise<void> {
  throw new Error("Not implemented: deleteReport");
}
