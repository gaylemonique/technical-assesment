import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import type { Client } from "./schemas";

/**
 * CONTRACT STUBS: implemented by the backend workstream.
 */

/** Alphabetical by name. */
export async function listClients(_supabase: SupabaseServerClient): Promise<Client[]> {
  throw new Error("Not implemented: listClients");
}

export async function getClient(
  _supabase: SupabaseServerClient,
  _clientId: string,
): Promise<Client | null> {
  throw new Error("Not implemented: getClient");
}
