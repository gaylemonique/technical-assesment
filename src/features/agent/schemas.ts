import { z } from "zod";

import { RAW_NOTES_MAX } from "@/features/reports/schemas";

/** What the "Prepare my week" button sends: the weekly being written, and the notes so far. */
export const prepareWeekInputSchema = z.object({
  clientId: z.uuid(),
  projectId: z.uuid().nullable(),
  weekStart: z.iso.date(),
  notes: z.string().max(RAW_NOTES_MAX),
});
export type PrepareWeekInput = z.infer<typeof prepareWeekInputSchema>;

/** What the agent hands back to the model loop at the end: validated by structured outputs. */
export const weekPlanOutputSchema = z.object({
  weekSummary: z.string(),
  questions: z.array(z.object({ question: z.string(), reason: z.string() })),
});
export type WeekPlanOutput = z.infer<typeof weekPlanOutputSchema>;

export type AgentQuestion = WeekPlanOutput["questions"][number];

/** One thing the agent looked at, in the order it did it. */
export type AgentStep = { tool: string; label: string };

export type WeekPlan = {
  steps: AgentStep[];
  summary: string;
  questions: AgentQuestion[];
  /** The week's dailies as notes ("" when there are none), so the form can add them. */
  dailiesNotes: string;
  days: number;
};

/** The most questions the VA is asked: enough to catch gaps, few enough to answer on a Friday. */
export const MAX_AGENT_QUESTIONS = 3;
