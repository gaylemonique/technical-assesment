import "server-only";

import { AppError } from "@/lib/action-result";

import type { SupabaseServerClient } from "./server";

/**
 * Returns the verified user id for this request. `getClaims` validates the JWT
 * signature, unlike `getSession`, so it is safe for authorization.
 */
export async function requireUserId(supabase: SupabaseServerClient): Promise<string> {
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) {
    throw new AppError("UNAUTHENTICATED", "Your session expired. Refresh the page to continue.");
  }
  return userId;
}
