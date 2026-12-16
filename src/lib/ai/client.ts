import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { serverEnv } from "@/lib/env";

let client: Anthropic | undefined;

/** Created on first use so importing this module never requires the API key (tests, builds). */
export function anthropicClient(): Anthropic {
  client ??= new Anthropic({ apiKey: serverEnv().ANTHROPIC_API_KEY });
  return client;
}
