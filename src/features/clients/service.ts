import "server-only";

import { AppError } from "@/lib/action-result";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import * as repo from "./repository";
import type { Client, ClientInput, UpdateClientInput } from "./schemas";

/**
 * Client use cases. The repository maps a duplicate name to AppError("CONFLICT").
 */

const NOT_FOUND_MESSAGE = "That client no longer exists.";

export async function createClient(
  supabase: SupabaseServerClient,
  userId: string,
  input: ClientInput,
): Promise<Client> {
  return repo.insertClient(supabase, userId, input);
}

export async function updateClient(
  supabase: SupabaseServerClient,
  userId: string,
  input: UpdateClientInput,
): Promise<Client> {
  const { id, ...fields } = input;
  const client = await repo.updateClientRow(supabase, userId, id, fields);
  if (!client) throw new AppError("NOT_FOUND", NOT_FOUND_MESSAGE);
  return client;
}

/** Deleting a client also deletes its reports (on delete cascade). */
export async function deleteClient(
  supabase: SupabaseServerClient,
  userId: string,
  clientId: string,
): Promise<void> {
  const deleted = await repo.deleteClientRow(supabase, userId, clientId);
  if (!deleted) throw new AppError("NOT_FOUND", NOT_FOUND_MESSAGE);
}
