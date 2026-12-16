import "server-only";

import { z } from "zod";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import { findAllClients, findClientById } from "./repository";
import type { Client } from "./schemas";

/** Alphabetical by name. */
export async function listClients(supabase: SupabaseServerClient): Promise<Client[]> {
  return findAllClients(supabase);
}

export async function getClient(
  supabase: SupabaseServerClient,
  clientId: string,
): Promise<Client | null> {
  // Route params are untrusted; a malformed id would otherwise be a Postgres error.
  if (!z.uuid().safeParse(clientId).success) return null;
  return findClientById(supabase, clientId);
}
