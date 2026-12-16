import "server-only";

import { z } from "zod";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import {
  countReportEvents,
  findReportById,
  findReportStatsRows,
  findReportSummaries,
} from "./repository";
import type { Report, ReportSummary, UsageStats } from "./schemas";
import { computeUsageStats } from "./stats";

/**
 * Read-side functions for Server Components. Row-level security scopes every
 * query to the signed-in user.
 */

const DEFAULT_LIST_LIMIT = 50;

/** Most recent first. */
export async function listReports(
  supabase: SupabaseServerClient,
  options: { limit?: number } = {},
): Promise<ReportSummary[]> {
  return findReportSummaries(supabase, options.limit ?? DEFAULT_LIST_LIMIT);
}

/** Null when it doesn't exist or isn't the user's. */
export async function getReport(
  supabase: SupabaseServerClient,
  reportId: string,
): Promise<Report | null> {
  // Route params are untrusted; a malformed id would otherwise be a Postgres error.
  if (!z.uuid().safeParse(reportId).success) return null;
  return findReportById(supabase, reportId);
}

export async function getUsageStats(supabase: SupabaseServerClient): Promise<UsageStats> {
  const [{ rows, total }, regenerations] = await Promise.all([
    findReportStatsRows(supabase),
    countReportEvents(supabase, "regenerated"),
  ]);
  return computeUsageStats(rows, { reportsGenerated: total, regenerations });
}
