import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { publicEnv } from "@/lib/public-env";

import type { Database } from "./database.types";

export type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/**
 * Per-request Supabase client for Server Components, Server Actions and Route
 * Handlers. Uses the publishable key, so every query runs as the signed-in user
 * and row-level security applies.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  // With Partial Prefetching, cookies() can resolve during a prerender, and
  // supabase-js reads Date.now() to check session expiry. io() keeps every
  // query after this point at request time.
  await io();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component, which can't set cookies.
            // Safe to ignore: src/proxy.ts refreshes the session on every request.
          }
        },
      },
    },
  );
}
