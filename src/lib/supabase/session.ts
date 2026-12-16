import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { publicEnv } from "@/lib/public-env";

import type { Database } from "./database.types";

/**
 * Runs in src/proxy.ts on every page request:
 *  1. refreshes an expired Supabase session and writes the new cookies, and
 *  2. signs first-time visitors in as anonymous guests, so the app works with
 *     no sign-up while still giving each visitor isolated, RLS-protected data.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Keep this call directly after createServerClient (Supabase SSR requirement).
  const { data } = await supabase.auth.getClaims();

  if (!data?.claims) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error("[proxy] anonymous sign-in failed", error.message);
    }
  }

  return response;
}
