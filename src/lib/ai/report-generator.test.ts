import Anthropic from "@anthropic-ai/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeContent } from "@/features/reports/fixtures.test-utils";
import { AppError } from "@/lib/action-result";

import { generateReportContent, type ReportGenerationInput } from "./report-generator";

const input: ReportGenerationInput = {
  rawNotes: "mon: inbox zero. tue: travel booked",
  tone: "friendly",
  weekStart: "2026-12-14",
  clientName: "Acme",
  contactName: "Dana",
  styleNotes: null,
  carryOver: null,
};

const parse = vi.fn();
const client = { beta: { messages: { parse } } } as unknown as Anthropic;

function message(overrides: Record<string, unknown> = {}) {
  return {
    model: "claude-opus-5-5",
    stop_reason: "end_turn",
    parsed_output: makeContent(),
    usage: { input_tokens: 900, output_tokens: 450 },
    ...overrides,
  };
}

async function generate() {
  let clock = 1_000;
  return generateReportContent(input, {
    client,
    model: "claude-opus-5-5",
    now: () => (clock += 2_500),
  });
}

async function expectAppError(code: AppError["code"]) {
  const error = await generate().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
  return error as AppError;
}

beforeEach(() => {
  parse.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("generateReportContent", () => {
  it("returns parsed content with usage and timing", async () => {
    parse.mockResolvedValue(message({ model: "claude-fallback-model" }));

    await expect(generate()).resolves.toEqual({
      content: makeContent(),
      model: "claude-fallback-model",
      inputTokens: 900,
      outputTokens: 450,
      durationMs: 2_500,
    });
  });

  it("sends structured output, medium effort and server-side fallbacks, without thinking params", async () => {
    parse.mockResolvedValue(message());
    await generate();

    const params = parse.mock.calls[0][0];
    expect(params.model).toBe("claude-opus-5-5");
    expect(params.output_config.effort).toBe("medium");
    expect(params.output_config.format.type).toBe("json_schema");
    expect(params.fallbacks).toBe("default");
    expect(params.betas).toContain("server-side-fallback-2026-07-01");
    expect(params).not.toHaveProperty("thinking");
    expect(params.system).not.toContain(input.rawNotes);
    expect(params.messages[0].content).toContain(input.rawNotes);
  });

  it("maps a refusal to AI_REFUSED", async () => {
    parse.mockResolvedValue(message({ stop_reason: "refusal", parsed_output: null }));
    await expectAppError("AI_REFUSED");
  });

  it("maps max_tokens to AI_UNAVAILABLE", async () => {
    parse.mockResolvedValue(message({ stop_reason: "max_tokens", parsed_output: null }));
    await expectAppError("AI_UNAVAILABLE");
  });

  it("maps a null parsed output to AI_UNAVAILABLE", async () => {
    parse.mockResolvedValue(message({ parsed_output: null }));
    await expectAppError("AI_UNAVAILABLE");
  });

  it("maps a rate limit to RATE_LIMITED", async () => {
    parse.mockRejectedValue(
      new Anthropic.RateLimitError(429, undefined, "rate limited", new Headers()),
    );
    await expectAppError("RATE_LIMITED");
  });

  it("maps auth and connection failures to AI_UNAVAILABLE with a generic message", async () => {
    parse.mockRejectedValueOnce(
      new Anthropic.AuthenticationError(401, undefined, "invalid x-api-key", new Headers()),
    );
    const authError = await expectAppError("AI_UNAVAILABLE");
    expect(authError.message).not.toMatch(/api-key/i);

    parse.mockRejectedValueOnce(new Anthropic.APIConnectionError({ message: "ECONNRESET" }));
    await expectAppError("AI_UNAVAILABLE");
  });

  it("maps a structured-output validation failure to AI_UNAVAILABLE", async () => {
    parse.mockRejectedValue(new Anthropic.AnthropicError("Failed to parse structured output"));
    await expectAppError("AI_UNAVAILABLE");
  });

  it("rethrows unexpected errors untouched", async () => {
    const bug = new TypeError("boom");
    parse.mockRejectedValue(bug);
    await expect(generate()).rejects.toBe(bug);
  });
});
