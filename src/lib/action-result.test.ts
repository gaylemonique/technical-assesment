import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { AppError, ok, toActionError } from "./action-result";

describe("toActionError", () => {
  it("passes AppError code and message through", () => {
    const result = toActionError(new AppError("NOT_FOUND", "Report not found."));
    expect(result).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Report not found." },
    });
  });

  it("turns a ZodError into field errors", () => {
    const parsed = z.object({ name: z.string().min(1, "Required") }).safeParse({ name: "" });
    const result = toActionError(parsed.error);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION");
      expect(result.error.fieldErrors).toEqual({ name: ["Required"] });
    }
  });

  it("hides details of unexpected errors", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = toActionError(new Error("db password leaked in message"));
    expect(result).toEqual({
      ok: false,
      error: { code: "INTERNAL", message: "Something went wrong. Please try again." },
    });
  });
});

describe("ok", () => {
  it("wraps data", () => {
    expect(ok(42)).toEqual({ ok: true, data: 42 });
  });
});
