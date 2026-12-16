import Anthropic from "@anthropic-ai/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/action-result";

import { suggestStyleRules, type StyleLearnerInput } from "./style-learner";

const input: StyleLearnerInput = {
  clientName: "Acme",
  styleNotes: null,
  edits: [{ weekStart: "2026-12-14", changes: [{ field: "Summary", before: "a", after: "b" }] }],
};

const parse = vi.fn();
const client = { beta: { messages: { parse } } } as unknown as Anthropic;
const run = () => suggestStyleRules(input, { client, model: "claude-opus-5-5" });

beforeEach(() => {
  parse.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("suggestStyleRules", () => {
  it("returns the parsed suggestions using structured output at low effort", async () => {
    const suggestions = [{ rule: "Keep it short.", evidence: "a → b" }];
    parse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: { suggestions } });

    await expect(run()).resolves.toEqual(suggestions);
    const params = parse.mock.calls[0][0];
    expect(params.output_config.effort).toBe("low");
    expect(params.output_config.format.type).toBe("json_schema");
    expect(params.messages[0].content).toContain("[Summary]");
  });

  it("maps a refusal to AI_REFUSED", async () => {
    parse.mockResolvedValue({ stop_reason: "refusal", parsed_output: null });
    await expect(run()).rejects.toMatchObject({ code: "AI_REFUSED" });
  });

  it("maps SDK errors to AppError", async () => {
    parse.mockRejectedValue(
      new Anthropic.RateLimitError(429, undefined, "slow down", new Headers()),
    );
    const error = await run().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe("RATE_LIMITED");
  });
});
