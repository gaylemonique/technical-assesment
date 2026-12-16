import "server-only";

import { z } from "zod";

import { formatEnvError } from "./env-error";

/**
 * Server-side environment, validated once on first use.
 * Public values (NEXT_PUBLIC_*) are read in `public-env.ts`.
 */
const serverEnvSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1, "ANTHROPIC_API_KEY is required"),
  ANTHROPIC_MODEL: z.string().min(1).default("claude-opus-5-5"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (!cached) {
    const parsed = serverEnvSchema.safeParse({
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
      ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || undefined,
    });
    if (!parsed.success) {
      throw formatEnvError(parsed.error);
    }
    cached = parsed.data;
  }
  return cached;
}
