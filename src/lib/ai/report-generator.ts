import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import { reportContentSchema, type ReportContent } from "@/features/reports/schemas";
import { AppError } from "@/lib/action-result";
import { serverEnv } from "@/lib/env";

import { anthropicClient } from "./client";
import { buildReportMessages, REPORT_SYSTEM_PROMPT, type ReportPromptInput } from "./prompts";

export type ReportGenerationInput = ReportPromptInput;

export type ReportGenerationResult = {
  content: ReportContent;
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

const UNAVAILABLE_MESSAGE = "The report writer is unavailable right now. Please try again shortly.";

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
      output_config: { effort: "medium", format: zodOutputFormat(reportContentSchema) },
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
    throw new AppError("AI_UNAVAILABLE", UNAVAILABLE_MESSAGE);
  }

  return {
    content: message.parsed_output,
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    durationMs,
  };
}

/** Most specific first: RateLimitError and the rest all extend APIError/AnthropicError. */
function toAiError(error: unknown): unknown {
  if (error instanceof AppError) return error;

  if (error instanceof Anthropic.RateLimitError) {
    console.error("[ai] rate limited", error.message);
    return new AppError("RATE_LIMITED", "Too many reports at once. Wait a minute and try again.", {
      cause: error,
    });
  }
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("[ai] authentication failed: check ANTHROPIC_API_KEY", error.message);
    return new AppError("AI_UNAVAILABLE", UNAVAILABLE_MESSAGE, { cause: error });
  }
  if (error instanceof Anthropic.APIError || error instanceof Anthropic.AnthropicError) {
    // Includes connection errors and structured-output validation failures.
    console.error("[ai] request failed", error);
    return new AppError("AI_UNAVAILABLE", UNAVAILABLE_MESSAGE, { cause: error });
  }
  return error;
}
