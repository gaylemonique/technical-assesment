import "server-only";

import { AppError } from "@/lib/action-result";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import * as repo from "./repository";
import type { Project, ProjectInput, SetProjectArchivedInput, UpdateProjectInput } from "./schemas";

/**
 * Project use cases. RLS ties each project to the user and its client; the
 * repository maps a duplicate title to CONFLICT and a foreign client to NOT_FOUND.
 */

const NOT_FOUND_MESSAGE = "That project no longer exists.";

export async function createProject(
  supabase: SupabaseServerClient,
  userId: string,
  input: ProjectInput,
): Promise<Project> {
  return repo.insertProject(supabase, userId, input);
}

export async function updateProject(
  supabase: SupabaseServerClient,
  userId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const { id, ...fields } = input;
  const project = await repo.updateProjectRow(supabase, userId, id, fields);
  if (!project) throw new AppError("NOT_FOUND", NOT_FOUND_MESSAGE);
  return project;
}

export async function setProjectArchived(
  supabase: SupabaseServerClient,
  userId: string,
  input: SetProjectArchivedInput,
): Promise<Project> {
  const project = await repo.updateProjectRow(supabase, userId, input.id, {
    archived: input.archived,
  });
  if (!project) throw new AppError("NOT_FOUND", NOT_FOUND_MESSAGE);
  return project;
}

/** Its reports are kept and simply lose the project (on delete set null). */
export async function deleteProject(
  supabase: SupabaseServerClient,
  userId: string,
  projectId: string,
): Promise<void> {
  const deleted = await repo.deleteProjectRow(supabase, userId, projectId);
  if (!deleted) throw new AppError("NOT_FOUND", NOT_FOUND_MESSAGE);
}
