import Anthropic from "@anthropic-ai/sdk";

import { AppError } from "@/lib/action-result";

export const AI_UNAVAILABLE_MESSAGE =
  "The report writer is unavailable right now. Please try again shortly.";

/** Most specific first: RateLimitError and the rest all extend APIError/AnthropicError. */
export function toAiError(error: unknown): unknown {
  if (error instanceof AppError) return error;

  if (error instanceof Anthropic.RateLimitError) {
    console.error("[ai] rate limited", error.message);
    return new AppError("RATE_LIMITED", "Too many reports at once. Wait a minute and try again.", {
      cause: error,
    });
  }
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("[ai] authentication failed: check ANTHROPIC_API_KEY", error.message);
    return new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE, { cause: error });
  }
  if (error instanceof Anthropic.APIError || error instanceof Anthropic.AnthropicError) {
    // Includes connection errors and structured-output validation failures.
    console.error("[ai] request failed", error);
    return new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE, { cause: error });
  }
  return error;
}
