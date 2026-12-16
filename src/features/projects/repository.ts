import "server-only";

import { AppError } from "@/lib/action-result";
import type { TableRow } from "@/lib/supabase/database.types";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import type { Project, ProjectInput } from "./schemas";

/** Postgres unique_violation: projects_client_title_key is unique on (client_id, lower(title)). */
const UNIQUE_VIOLATION = "23505";
/** RLS rejected the insert: the client isn't the user's (or no longer exists). */
const RLS_VIOLATION = "42501";

type PostgrestErrorLike = { code?: string; message: string };

export function toProject(row: TableRow<"projects">): Project {
  return {
    id: row.id,
    clientId: row.client_id,
    title: row.title,
    description: row.description,
    archived: row.archived_at !== null,
    createdAt: row.created_at,
  };
}

function dbError(operation: string, error: PostgrestErrorLike): Error {
  if (error.code === UNIQUE_VIOLATION) {
    return new AppError("CONFLICT", "This client already has a project with that title.", {
      cause: error,
    });
  }
  if (error.code === RLS_VIOLATION) {
    return new AppError("NOT_FOUND", "That client no longer exists.", { cause: error });
  }
  return new Error(`[projects] ${operation} failed: ${error.message}`, { cause: error });
}

/** Every project, active first, then by title. */
export async function findAllProjects(supabase: SupabaseServerClient): Promise<Project[]> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("archived_at", { ascending: true, nullsFirst: true })
    .order("title");
  if (error) throw dbError("list", error);
  return data.map(toProject);
}

export async function findProjectById(
  supabase: SupabaseServerClient,
  projectId: string,
): Promise<Project | null> {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw dbError("get", error);
  return data ? toProject(data) : null;
}

export async function insertProject(
  supabase: SupabaseServerClient,
  userId: string,
  input: ProjectInput,
): Promise<Project> {
  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: userId,
      client_id: input.clientId,
      title: input.title,
      description: input.description,
    })
    .select("*")
    .single();
  if (error) throw dbError("insert", error);
  return toProject(data);
}

export type ProjectPatch = { title?: string; description?: string | null; archived?: boolean };

/** Null when the project doesn't exist or isn't the user's. */
export async function updateProjectRow(
  supabase: SupabaseServerClient,
  userId: string,
  projectId: string,
  patch: ProjectPatch,
): Promise<Project | null> {
  const { data, error } = await supabase
    .from("projects")
    .update({
      title: patch.title,
      description: patch.description,
      archived_at:
        patch.archived === undefined ? undefined : patch.archived ? new Date().toISOString() : null,
    })
    .eq("id", projectId)
    .eq("user_id", userId)
    .select("*")
    .maybeSingle();
  if (error) throw dbError("update", error);
  return data ? toProject(data) : null;
}

/** Returns whether a row was deleted. Its reports stay, without a project. */
export async function deleteProjectRow(
  supabase: SupabaseServerClient,
  userId: string,
  projectId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("user_id", userId)
    .select("id");
  if (error) throw dbError("delete", error);
  return data.length > 0;
}
