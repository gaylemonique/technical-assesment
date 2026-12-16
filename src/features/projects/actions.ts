"use server";

import { revalidatePath } from "next/cache";

import { ok, toActionError, type ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  deleteProjectInputSchema,
  projectInputSchema,
  setProjectArchivedInputSchema,
  updateProjectInputSchema,
  type Project,
} from "./schemas";
import * as projects from "./service";

export async function createProjectAction(input: unknown): Promise<ActionResult<Project>> {
  try {
    const data = projectInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const project = await projects.createProject(supabase, userId, data);
    revalidatePath("/", "layout");
    return ok(project);
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateProjectAction(input: unknown): Promise<ActionResult<Project>> {
  try {
    const data = updateProjectInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const project = await projects.updateProject(supabase, userId, data);
    revalidatePath("/", "layout");
    return ok(project);
  } catch (error) {
    return toActionError(error);
  }
}

export async function setProjectArchivedAction(input: unknown): Promise<ActionResult<Project>> {
  try {
    const data = setProjectArchivedInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const project = await projects.setProjectArchived(supabase, userId, data);
    revalidatePath("/", "layout");
    return ok(project);
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteProjectAction(input: unknown): Promise<ActionResult> {
  try {
    const { id } = deleteProjectInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    await projects.deleteProject(supabase, userId, id);
    revalidatePath("/", "layout");
    return ok(undefined);
  } catch (error) {
    return toActionError(error);
  }
}
