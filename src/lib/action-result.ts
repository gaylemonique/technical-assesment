import { z } from "zod";

/**
 * Every server action returns this shape instead of throwing, so client
 * components can render errors without try/catch and nothing internal leaks.
 */
export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: ActionError };

export type ActionError = {
  code: AppErrorCode;
  message: string;
  /** Per-field messages for form validation errors. */
  fieldErrors?: Record<string, string[]>;
};

export type AppErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "AI_UNAVAILABLE"
  | "AI_REFUSED"
  | "RATE_LIMITED"
  | "INTERNAL";

/** A failure the service layer expects and the user can be told about. */
export class AppError extends Error {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AppError";
    this.code = code;
  }
}

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });

/** Map anything thrown in an action to a safe, user-facing result. */
export function toActionError(error: unknown): ActionResult<never> {
  if (error instanceof AppError) {
    return { ok: false, error: { code: error.code, message: error.message } };
  }
  if (error instanceof z.ZodError) {
    return {
      ok: false,
      error: {
        code: "VALIDATION",
        message: "Please check the highlighted fields.",
        fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
      },
    };
  }
  console.error("[action] unexpected error", error);
  return {
    ok: false,
    error: { code: "INTERNAL", message: "Something went wrong. Please try again." },
  };
}
