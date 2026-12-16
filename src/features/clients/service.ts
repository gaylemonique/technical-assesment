import "server-only";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import type { Client, ClientInput, UpdateClientInput } from "./schemas";

/**
 * Client use cases. Throw AppError("CONFLICT") for a duplicate name.
 *
 * CONTRACT STUBS: implemented by the backend workstream.
 */

export async function createClient(
  _supabase: SupabaseServerClient,
  _userId: string,
  _input: ClientInput,
): Promise<Client> {
  throw new Error("Not implemented: createClient");
}

export async function updateClient(
  _supabase: SupabaseServerClient,
  _userId: string,
  _input: UpdateClientInput,
): Promise<Client> {
  throw new Error("Not implemented: updateClient");
}

export async function deleteClient(
  _supabase: SupabaseServerClient,
  _userId: string,
  _clientId: string,
): Promise<void> {
  throw new Error("Not implemented: deleteClient");
}
