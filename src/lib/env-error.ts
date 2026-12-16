import type { z } from "zod";

/**
 * Turn an env validation failure into one actionable message instead of a raw
 * Zod issue dump, e.g. when someone runs `npm run dev` before creating .env.local.
 */
export function formatEnvError(error: z.ZodError): Error {
  const names = [...new Set(error.issues.map((issue) => issue.path.join(".")))];
  return new Error(
    `Missing or invalid environment variables: ${names.join(", ")}.\n` +
      "Copy .env.example to .env.local, fill in the values, then restart the dev server. " +
      "See README.md → Setup.",
  );
}
