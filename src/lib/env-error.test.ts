import { describe, expect, it } from "vitest";
import { z } from "zod";

import { formatEnvError } from "./env-error";

describe("formatEnvError", () => {
  it("names each missing variable once and says how to fix it", () => {
    const schema = z.object({ A_URL: z.url(), B_KEY: z.string().min(1) });
    const result = schema.safeParse({});
    expect(result.success).toBe(false);

    const message = formatEnvError(result.error!).message;
    expect(message).toContain("A_URL, B_KEY");
    expect(message).toContain("Copy .env.example to .env.local");
  });
});
