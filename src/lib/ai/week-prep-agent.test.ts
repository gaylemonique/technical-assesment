import Anthropic from "@anthropic-ai/sdk";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/action-result";

import { prepareWeek, type WeekPrepTools } from "./week-prep-agent";

const parse = vi.fn();
const client = { beta: { messages: { parse } } } as unknown as Anthropic;

const input = {
  clientName: "Acme",
  projectTitle: "Website redesign",
  weekStart: "2026-12-14",
  notes: "fri - call with Dana",
};

function tools(): WeekPrepTools {
  return {
    readWeekDailies: vi
      .fn()
      .mockResolvedValue({ text: "Tue: shipped", label: "Read 2 daily updates" }),
    readLastWeekPromises: vi
      .fn()
      .mockResolvedValue({ text: "- Send copy to Dana", label: "Checked 1 promise" }),
    readClientProfile: vi
      .fn()
      .mockResolvedValue({ text: "Client: Acme", label: "Read style notes" }),
  };
}

function toolTurn(names: string[]) {
  return {
    model: "claude-opus-5-5",
    stop_reason: "tool_use",
    content: names.map((name, i) => ({
      type: "tool_use",
      id: `call_${i}_${name}`,
      name,
      input: {},
    })),
    parsed_output: null,
  };
}

function finalTurn(questions = [{ question: "Did the copy go to Dana?", reason: "Promised" }]) {
  return {
    model: "claude-opus-5-5",
    stop_reason: "end_turn",
    content: [{ type: "text", text: "{}" }],
    parsed_output: { weekSummary: "Homepage shipped.", questions },
  };
}

async function run(t = tools()) {
  return prepareWeek(input, t, { client, model: "claude-opus-5-5" });
}

async function expectAppError(code: AppError["code"]) {
  const error = await run().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
}

beforeEach(() => {
  parse.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("prepareWeek", () => {
  it("runs the tools Claude asks for, sends all results in one turn, and returns the plan", async () => {
    parse
      .mockResolvedValueOnce(
        toolTurn(["read_week_dailies", "read_last_week_promises", "read_client_profile"]),
      )
      .mockResolvedValueOnce(finalTurn());
    const t = tools();

    const result = await run(t);

    expect(t.readWeekDailies).toHaveBeenCalledOnce();
    expect(t.readLastWeekPromises).toHaveBeenCalledOnce();
    expect(t.readClientProfile).toHaveBeenCalledOnce();
    expect(result.steps.map((step) => step.label)).toEqual([
      "Read 2 daily updates",
      "Checked 1 promise",
      "Read style notes",
    ]);
    expect(result.weekSummary).toBe("Homepage shipped.");
    expect(result.questions).toHaveLength(1);

    const second = parse.mock.calls[1][0];
    expect(second.messages).toHaveLength(3);
    const results = second.messages[2];
    expect(results.role).toBe("user");
    expect(results.content).toHaveLength(3);
    expect(results.content[1]).toMatchObject({
      type: "tool_result",
      tool_use_id: "call_1_read_last_week_promises",
      content: "- Send copy to Dana",
    });
  });

  it("keeps notes out of the system prompt and offers strict, input-free tools", async () => {
    parse.mockResolvedValueOnce(finalTurn([]));
    await run();
    const request = parse.mock.calls[0][0];
    expect(request.system).not.toContain("call with Dana");
    expect(request.messages[0].content).toContain("call with Dana");
    expect(request.tools).toHaveLength(3);
    for (const tool of request.tools) {
      expect(tool.strict).toBe(true);
      expect(tool.input_schema.properties).toEqual({});
    }
  });

  it("reads each source once even when Claude asks twice", async () => {
    parse
      .mockResolvedValueOnce(toolTurn(["read_week_dailies"]))
      .mockResolvedValueOnce(toolTurn(["read_week_dailies"]))
      .mockResolvedValueOnce(finalTurn());
    const t = tools();
    const result = await run(t);
    expect(t.readWeekDailies).toHaveBeenCalledOnce();
    expect(result.steps).toHaveLength(1);
  });

  it("caps the questions at three", async () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ question: `Q${i}?`, reason: "r" }));
    parse.mockResolvedValueOnce(finalTurn(many));
    expect((await run()).questions).toHaveLength(3);
  });

  it("reports an unknown tool and a failed read back to Claude as errors", async () => {
    parse.mockResolvedValueOnce(toolTurn(["delete_everything", "read_week_dailies"]));
    parse.mockResolvedValueOnce(finalTurn());
    const t = tools();
    vi.mocked(t.readWeekDailies).mockRejectedValue(new Error("db down"));
    const result = await run(t);
    const results = parse.mock.calls[1][0].messages[2].content;
    expect(results[0]).toMatchObject({ is_error: true, content: "Unknown tool." });
    expect(results[1]).toMatchObject({ is_error: true });
    expect(result.steps).toEqual([]);
  });

  it("maps a refusal to AI_REFUSED", async () => {
    parse.mockResolvedValueOnce({ ...finalTurn(), stop_reason: "refusal", parsed_output: null });
    await expectAppError("AI_REFUSED");
  });

  it("gives up after too many turns", async () => {
    parse.mockResolvedValue(toolTurn(["read_client_profile"]));
    await expectAppError("AI_UNAVAILABLE");
    expect(parse).toHaveBeenCalledTimes(6);
  });

  it("maps SDK errors", async () => {
    parse.mockRejectedValueOnce(
      new Anthropic.RateLimitError(429, undefined, "slow down", new Headers()),
    );
    await expectAppError("RATE_LIMITED");
  });
});
