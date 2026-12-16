import { z } from "zod";

export const REPORT_TONES = ["formal", "friendly", "concise"] as const;
export const reportToneSchema = z.enum(REPORT_TONES);
export type ReportTone = z.infer<typeof reportToneSchema>;

/** Weekly: Monday-to-Friday update. Daily: end-of-day update for one day. */
export const REPORT_KINDS = ["weekly", "daily"] as const;
export const reportKindSchema = z.enum(REPORT_KINDS);
export type ReportKind = z.infer<typeof reportKindSchema>;

export const RAW_NOTES_MAX = 20_000;

/**
 * The structured report the AI produces and the user edits.
 *
 * Every field is required (nullable instead of optional) so the same schema
 * can be used as the Claude structured-output format.
 */
export const reportContentSchema = z.object({
  subject: z.string().min(1).max(200),
  summary: z.string().min(1).max(1200),
  accomplishments: z.array(z.string().min(1).max(400)).max(20),
  inProgress: z.array(z.string().min(1).max(400)).max(20),
  blockers: z
    .array(
      z.object({
        issue: z.string().min(1).max(400),
        ask: z.string().max(400).nullable(),
      }),
    )
    .max(10),
  nextWeek: z.array(z.string().min(1).max(400)).max(20),
  hoursWorked: z.number().min(0).max(168).nullable(),
});
export type ReportContent = z.infer<typeof reportContentSchema>;

/**
 * What happened to one thing the client was told last week. `evidence` quotes
 * the line in this week's notes that shows it, so the VA can check the call.
 */
export const FOLLOW_UP_STATUSES = ["done", "in_progress", "not_mentioned"] as const;
export const followUpSchema = z.object({
  item: z.string().min(1).max(400),
  status: z.enum(FOLLOW_UP_STATUSES),
  evidence: z.string().max(300).nullable(),
});
export type FollowUp = z.infer<typeof followUpSchema>;
export type FollowUpStatus = FollowUp["status"];

export const FOLLOW_UPS_MAX = 30;
export const followUpsSchema = z.array(followUpSchema).max(FOLLOW_UPS_MAX);

/** The AI's full answer: the client-facing report plus the private follow-up check. */
export const generatedReportSchema = reportContentSchema.extend({ followUps: followUpsSchema });
export type GeneratedReport = z.infer<typeof generatedReportSchema>;

/**
 * A standing preference inferred from how the VA edits drafts for one client,
 * with the edit that shows it.
 */
export const styleSuggestionSchema = z.object({
  rule: z.string().min(1).max(200),
  evidence: z.string().min(1).max(300),
});
export type StyleSuggestion = z.infer<typeof styleSuggestionSchema>;
export const styleSuggestionsSchema = z.object({
  suggestions: z.array(styleSuggestionSchema).max(5),
});

export const suggestStyleNotesInputSchema = z.object({ clientId: z.uuid() });

/** Which week's dailies to turn into notes for a weekly report. */
export const weekDailiesInputSchema = z.object({
  clientId: z.uuid(),
  projectId: z.uuid().nullable(),
  weekStart: z.iso.date(),
});
export type WeekDailiesInput = z.infer<typeof weekDailiesInputSchema>;

/** The week's dailies as notes; `days` is 0 when there are none yet. */
export type WeekDailiesNotes = { days: number; notes: string };

export type StyleSuggestionsResult = {
  suggestions: StyleSuggestion[];
  /** How many edited reports the suggestions were drawn from. */
  editedReports: number;
};

/** ISO date (YYYY-MM-DD) of the Monday the report covers. */
export const weekStartSchema = z.iso.date();

export const generateReportInputSchema = z.object({
  clientId: z.uuid(),
  /** Optional: the client's project this report is about. */
  projectId: z.uuid().nullable(),
  kind: reportKindSchema,
  /** The day a daily covers, or any day in the week a weekly covers (YYYY-MM-DD). */
  reportDate: z.iso.date(),
  rawNotes: z.string().trim().min(20, "Add a bit more detail (20+ characters).").max(RAW_NOTES_MAX),
  tone: reportToneSchema,
});
export type GenerateReportInput = z.infer<typeof generateReportInputSchema>;

export const regenerateReportInputSchema = z.object({
  reportId: z.uuid(),
  tone: reportToneSchema.optional(),
});
export type RegenerateReportInput = z.infer<typeof regenerateReportInputSchema>;

export const updateReportContentInputSchema = z.object({
  reportId: z.uuid(),
  content: reportContentSchema,
});
export type UpdateReportContentInput = z.infer<typeof updateReportContentInputSchema>;

export const COPY_FORMATS = ["email", "slack"] as const;
export const copyFormatSchema = z.enum(COPY_FORMATS);
export type CopyFormat = z.infer<typeof copyFormatSchema>;

export const markReportCopiedInputSchema = z.object({
  reportId: z.uuid(),
  format: copyFormatSchema,
});
export type MarkReportCopiedInput = z.infer<typeof markReportCopiedInputSchema>;

/** A report as the UI sees it. */
export type Report = {
  id: string;
  clientId: string;
  clientName: string;
  /** The client's project this report is about, if any. */
  projectId: string | null;
  projectTitle: string | null;
  kind: ReportKind;
  /** Monday of the report's week, for both kinds. */
  weekStart: string;
  /** The day a daily covers; equals weekStart for a weekly. */
  reportDate: string;
  rawNotes: string;
  tone: ReportTone;
  generatedContent: ReportContent;
  finalContent: ReportContent;
  /** Last week's commitments checked against this week's notes. Never sent to the client. */
  followUps: FollowUp[];
  model: string;
  generationMs: number;
  copiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ReportSummary = Pick<
  Report,
  | "id"
  | "clientId"
  | "clientName"
  | "projectId"
  | "projectTitle"
  | "kind"
  | "weekStart"
  | "reportDate"
  | "createdAt"
  | "copiedAt"
> & { subject: string };

/** Aggregates behind the "is it working?" dashboard. */
export type UsageStats = {
  reportsGenerated: number;
  reportsCopied: number;
  regenerations: number;
  /** Median ms from submit to draft, null with no reports. */
  medianGenerationMs: number | null;
  /** Share of copied reports sent without edits, 0..1, null with none copied. */
  copiedUneditedRate: number | null;
};
