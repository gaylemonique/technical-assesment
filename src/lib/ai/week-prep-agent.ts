import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import {
  MAX_AGENT_QUESTIONS,
  weekPlanOutputSchema,
  type AgentStep,
  type WeekPlanOutput,
} from "@/features/agent/schemas";
import { AppError } from "@/lib/action-result";
import { serverEnv } from "@/lib/env";

import { anthropicClient } from "./client";
import { AI_UNAVAILABLE_MESSAGE, toAiError } from "./errors";
import {
  buildWeekPrepMessages,
  WEEK_PREP_SYSTEM_PROMPT,
  type WeekPrepPromptInput,
} from "./prompts";

/** What a tool found: the text the model reads, and a line the VA sees in the step list. */
export type ToolOutput = { text: string; label: string };

/** The VA's own data, read on demand. The service builds these over the user's RLS session. */
export type WeekPrepTools = {
  readWeekDailies: () => Promise<ToolOutput>;
  readLastWeekPromises: () => Promise<ToolOutput>;
  readClientProfile: () => Promise<ToolOutput>;
};

export type WeekPrepResult = WeekPlanOutput & { steps: AgentStep[]; model: string };

export type WeekPrepDeps = { client?: Anthropic; model?: string };

const MAX_TOKENS = 16_000;
// Three reads, maybe a retry, then the answer. More turns than this means it's looping.
const MAX_TURNS = 6;
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

// No inputs: every tool reads the week the VA already picked, so the model can't
// point it at another client's data.
const NO_INPUT = {
  type: "object" as const,
  properties: {},
  required: [],
  additionalProperties: false,
};

const TOOLS: { name: string; description: string; run: keyof WeekPrepTools }[] = [
  {
    name: "read_week_dailies",
    description:
      "The daily end-of-day updates the VA already sent this client this week, for this project, oldest first: done, in progress, blockers, plans and hours per day.",
    run: "readWeekDailies",
  },
  {
    name: "read_last_week_promises",
    description:
      "What the previous weekly report told this client to expect: its next-week plans, unfinished work and open blockers.",
    run: "readLastWeekPromises",
  },
  {
    name: "read_client_profile",
    description:
      "The client's name, contact person, usual tone, style notes for reports, and the project's description.",
    run: "readClientProfile",
  },
];

const TOOL_DEFINITIONS: Anthropic.Beta.BetaTool[] = TOOLS.map((tool) => ({
  name: tool.name,
  description: tool.description,
  input_schema: NO_INPUT,
  strict: true,
}));

/**
 * The Friday agent: Claude reads the week through the tools (in whatever order it
 * chooses), then returns a short summary and the questions to ask the VA.
 */
export async function prepareWeek(
  input: WeekPrepPromptInput,
  tools: WeekPrepTools,
  deps: WeekPrepDeps = {},
): Promise<WeekPrepResult> {
  const client = deps.client ?? anthropicClient();
  const model = deps.model ?? serverEnv().ANTHROPIC_MODEL;
  const messages: Anthropic.Beta.BetaMessageParam[] = buildWeekPrepMessages(input);
  const steps: AgentStep[] = [];
  const done = new Map<string, string>();

  for (let turn = 0; turn < MAX_TURNS; turn += 1) {
    let message;
    try {
      message = await client.beta.messages.parse({
        model,
        max_tokens: MAX_TOKENS,
        system: WEEK_PREP_SYSTEM_PROMPT,
        tools: TOOL_DEFINITIONS,
        messages,
        output_config: { effort: "medium", format: zodOutputFormat(weekPlanOutputSchema) },
        betas: [FALLBACK_BETA],
        fallbacks: "default",
      });
    } catch (error) {
      throw toAiError(error);
    }

    if (message.stop_reason === "refusal") {
      throw new AppError(
        "AI_REFUSED",
        "The Friday check declined this week. Try removing sensitive details from the notes.",
      );
    }
    if (message.stop_reason === "max_tokens") {
      console.error("[ai] week prep hit max_tokens", { model: message.model });
      throw new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE);
    }

    if (message.stop_reason !== "tool_use") {
      if (!message.parsed_output) {
        console.error("[ai] week prep returned no parsed output", {
          model: message.model,
          stopReason: message.stop_reason,
        });
        throw new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE);
      }
      return {
        weekSummary: message.parsed_output.weekSummary,
        questions: message.parsed_output.questions.slice(0, MAX_AGENT_QUESTIONS),
        steps,
        model: message.model,
      };
    }

    messages.push({ role: "assistant", content: message.content });
    const calls = message.content.filter(
      (block): block is Anthropic.Beta.BetaToolUseBlock => block.type === "tool_use",
    );
    // All results go back in one user turn, as the API expects for parallel calls.
    const results = await Promise.all(calls.map((call) => runTool(call, tools, steps, done)));
    messages.push({ role: "user", content: results });
  }

  console.error("[ai] week prep did not finish", { turns: MAX_TURNS });
  throw new AppError("AI_UNAVAILABLE", AI_UNAVAILABLE_MESSAGE);
}

async function runTool(
  call: Anthropic.Beta.BetaToolUseBlock,
  tools: WeekPrepTools,
  steps: AgentStep[],
  done: Map<string, string>,
): Promise<Anthropic.Beta.BetaToolResultBlockParam> {
  const tool = TOOLS.find((item) => item.name === call.name);
  if (!tool) {
    return { type: "tool_result", tool_use_id: call.id, content: "Unknown tool.", is_error: true };
  }
  // A repeat call reads the same data: answer from the first read, and list the step once.
  const cached = done.get(tool.name);
  if (cached !== undefined) {
    return { type: "tool_result", tool_use_id: call.id, content: cached };
  }
  try {
    const output = await tools[tool.run]();
    done.set(tool.name, output.text);
    steps.push({ tool: tool.name, label: output.label });
    return { type: "tool_result", tool_use_id: call.id, content: output.text };
  } catch (error) {
    console.error("[ai] week prep tool failed", { tool: tool.name, error });
    return {
      type: "tool_result",
      tool_use_id: call.id,
      content: "This information couldn't be read right now.",
      is_error: true,
    };
  }
}
