import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import type { Report, ReportSummary, UsageStats } from "./schemas";

/**
 * Read-side functions for Server Components. Row-level security scopes every
 * query to the signed-in user.
 *
 * CONTRACT STUBS: implemented by the backend workstream.
 */

/** Most recent first. */
export async function listReports(
  _supabase: SupabaseServerClient,
  _options?: { limit?: number },
): Promise<ReportSummary[]> {
  throw new Error("Not implemented: listReports");
}

/** Null when it doesn't exist or isn't the user's. */
export async function getReport(
  _supabase: SupabaseServerClient,
  _reportId: string,
): Promise<Report | null> {
  throw new Error("Not implemented: getReport");
}

export async function getUsageStats(_supabase: SupabaseServerClient): Promise<UsageStats> {
  throw new Error("Not implemented: getUsageStats");
}
