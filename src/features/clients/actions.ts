"use server";

import { revalidatePath } from "next/cache";

import { ok, toActionError, type ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import {
  clientInputSchema,
  deleteClientInputSchema,
  updateClientInputSchema,
  type Client,
} from "./schemas";
import * as clients from "./service";

export async function createClientAction(input: unknown): Promise<ActionResult<Client>> {
  try {
    const data = clientInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const client = await clients.createClient(supabase, userId, data);
    revalidatePath("/", "layout");
    return ok(client);
  } catch (error) {
    return toActionError(error);
  }
}

export async function updateClientAction(input: unknown): Promise<ActionResult<Client>> {
  try {
    const data = updateClientInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    const client = await clients.updateClient(supabase, userId, data);
    revalidatePath("/", "layout");
    return ok(client);
  } catch (error) {
    return toActionError(error);
  }
}

export async function deleteClientAction(input: unknown): Promise<ActionResult> {
  try {
    const { id } = deleteClientInputSchema.parse(input);
    const supabase = await createSupabaseServerClient();
    const userId = await requireUserId(supabase);
    await clients.deleteClient(supabase, userId, id);
    revalidatePath("/", "layout");
    return ok(undefined);
  } catch (error) {
    return toActionError(error);
  }
}
