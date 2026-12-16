import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import { styleSuggestionsSchema, type StyleSuggestion } from "@/features/reports/schemas";
import { AppError } from "@/lib/action-result";
import { serverEnv } from "@/lib/env";

import { anthropicClient } from "./client";
import { AI_UNAVAILABLE_MESSAGE, toAiError } from "./errors";
import { buildStyleMessages, STYLE_SYSTEM_PROMPT, type StylePromptInput } from "./prompts";

export type StyleLearnerInput = StylePromptInput;
export type StyleLearner = (input: StyleLearnerInput) => Promise<StyleSuggestion[]>;

export async function suggestStyleRules(
  input: StyleLearnerInput,
  deps: { client?: Anthropic; model?: string } = {},
): Promise<StyleSuggestion[]> {
  const client = deps.client ?? anthropicClient();
  const model = deps.model ?? serverEnv().ANTHROPIC_MODEL;

  let message;
  try {
    message = await client.beta.messages.parse({
      model,
      max_tokens: 8_000,
      system: STYLE_SYSTEM_PROMPT,
      messages: buildStyleMessages(input),
      output_config: { effort: "low", format: zodOutputFormat(styleSuggestionsSchema) },
    });
  } catch (error) {
    throw toAiError(error);
  }

  if (message.stop_reason === "refusal") {
    throw new AppError("AI_REFUSED", "The AI declined to review these edits.");
  }
  if (!message.parsed_output) {
    console.error("[ai] style suggestions returned no parsed output", {
      model: message.model,
      stopReason: message.stop_reason,
    });
    throw new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE);
  }
  return message.parsed_output.suggestions;
}
