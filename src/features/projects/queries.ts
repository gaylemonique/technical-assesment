import "server-only";

import { z } from "zod";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import { findAllProjects, findProjectById } from "./repository";
import type { Project } from "./schemas";

/** Active projects first, then archived; each group by title. */
export async function listProjects(supabase: SupabaseServerClient): Promise<Project[]> {
  return findAllProjects(supabase);
}

export async function getProject(
  supabase: SupabaseServerClient,
  projectId: string,
): Promise<Project | null> {
  if (!z.uuid().safeParse(projectId).success) return null;
  return findProjectById(supabase, projectId);
}
