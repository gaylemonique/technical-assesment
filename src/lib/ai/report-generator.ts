import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import {
  generatedReportSchema,
  type FollowUp,
  type ReportContent,
} from "@/features/reports/schemas";
import { AppError } from "@/lib/action-result";
import { serverEnv } from "@/lib/env";

import { anthropicClient } from "./client";
import { AI_UNAVAILABLE_MESSAGE, toAiError } from "./errors";
import { buildReportMessages, REPORT_SYSTEM_PROMPT, type ReportPromptInput } from "./prompts";

export type ReportGenerationInput = ReportPromptInput;

export type ReportGenerationResult = {
  content: ReportContent;
  /** Last week's commitments checked against the notes; empty without a previous report. */
  followUps: FollowUp[];
  /** The model that actually served the request (may be a fallback model). */
  model: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
};

export type ReportGenerator = (input: ReportGenerationInput) => Promise<ReportGenerationResult>;

export type ReportGeneratorDeps = {
  client?: Anthropic;
  model?: string;
  now?: () => number;
};

// Thinking is always on for this model and counts against max_tokens, so leave headroom.
const MAX_TOKENS = 16_000;

// Retries the request on a substitute model server-side when the requested one declines.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export async function generateReportContent(
  input: ReportGenerationInput,
  deps: ReportGeneratorDeps = {},
): Promise<ReportGenerationResult> {
  const client = deps.client ?? anthropicClient();
  const model = deps.model ?? serverEnv().ANTHROPIC_MODEL;
  const now = deps.now ?? Date.now;

  const startedAt = now();
  let message;
  try {
    message = await client.beta.messages.parse({
      model,
      max_tokens: MAX_TOKENS,
      system: REPORT_SYSTEM_PROMPT,
      messages: buildReportMessages(input),
      output_config: { effort: "medium", format: zodOutputFormat(generatedReportSchema) },
      betas: [FALLBACK_BETA],
      fallbacks: "default",
    });
  } catch (error) {
    throw toAiError(error);
  }
  const durationMs = Math.max(0, Math.round(now() - startedAt));

  if (message.stop_reason === "refusal") {
    throw new AppError(
      "AI_REFUSED",
      "The AI declined to write this report. Try rewording or removing sensitive details from the notes.",
    );
  }
  if (message.stop_reason === "max_tokens") {
    console.error("[ai] report generation hit max_tokens", { model: message.model });
    throw new AppError("AI_UNAVAILABLE", "The report came out too long. Try shorter notes.");
  }
  if (!message.parsed_output) {
    console.error("[ai] report generation returned no parsed output", {
      model: message.model,
      stopReason: message.stop_reason,
    });
    throw new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE);
  }

  const { followUps, ...content } = message.parsed_output;
  return {
    content,
    // The model only gets commitments to check when there was a previous report.
    followUps: input.previousWeek?.commitments.length ? followUps : [],
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    durationMs,
  };
}
