import "server-only";

import { AppError } from "@/lib/action-result";
import type { TableInsert, TableRow, TableUpdate } from "@/lib/supabase/database.types";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import type { Client, ClientInput } from "./schemas";

/** Postgres unique_violation: clients_user_name_key is unique on (user_id, lower(name)). */
const UNIQUE_VIOLATION = "23505";

const DUPLICATE_NAME = "You already have a client with that name.";

type PostgrestErrorLike = { code?: string; message: string };

export function toClient(row: TableRow<"clients">): Client {
  return {
    id: row.id,
    name: row.name,
    contactName: row.contact_name,
    tone: row.tone,
    reportKind: row.report_kind,
    styleNotes: row.style_notes,
    createdAt: row.created_at,
  };
}

function toClientColumns(input: ClientInput): TableInsert<"clients"> & TableUpdate<"clients"> {
  return {
    name: input.name,
    contact_name: input.contactName,
    tone: input.tone,
    report_kind: input.reportKind,
    style_notes: input.styleNotes,
  };
}

function dbError(operation: string, error: PostgrestErrorLike): Error {
  if (error.code === UNIQUE_VIOLATION) {
    return new AppError("CONFLICT", DUPLICATE_NAME, { cause: error });
  }
  return new Error(`[clients] ${operation} failed: ${error.message}`, { cause: error });
}

export async function findAllClients(supabase: SupabaseServerClient): Promise<Client[]> {
  const { data, error } = await supabase.from("clients").select("*").order("name");
  if (error) throw dbError("list", error);
  return data.map(toClient);
}

export async function findClientById(
  supabase: SupabaseServerClient,
  clientId: string,
): Promise<Client | null> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .maybeSingle();
  if (error) throw dbError("get", error);
  return data ? toClient(data) : null;
}

export async function insertClient(
  supabase: SupabaseServerClient,
  userId: string,
  input: ClientInput,
): Promise<Client> {
  const { data, error } = await supabase
    .from("clients")
    .insert({ ...toClientColumns(input), user_id: userId })
    .select("*")
    .single();
  if (error) throw dbError("insert", error);
  return toClient(data);
}

/** Null when the client doesn't exist or isn't the user's. */
export async function updateClientRow(
  supabase: SupabaseServerClient,
  userId: string,
  clientId: string,
  input: ClientInput,
): Promise<Client | null> {
  const { data, error } = await supabase
    .from("clients")
    .update(toClientColumns(input))
    .eq("id", clientId)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();
  if (error) throw dbError("update", error);
  return data ? toClient(data) : null;
}

/** Returns whether a row was deleted. */
export async function deleteClientRow(
  supabase: SupabaseServerClient,
  userId: string,
  clientId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw dbError("delete", error);
  return data.length > 0;
}
