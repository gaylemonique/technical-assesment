import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import * as repo from "./repository";
import type { Client } from "./schemas";
import { createClient, deleteClient, updateClient } from "./service";

vi.mock("./repository");

const supabase = {} as SupabaseServerClient;
const userId = "33333333-3333-4333-8333-333333333333";
const fields = {
  name: "Acme",
  contactName: "Dana",
  tone: "friendly" as const,
  reportKind: "weekly" as const,
  styleNotes: null,
};
const client: Client = {
  id: "22222222-2222-4222-8222-222222222222",
  createdAt: "2026-12-01T00:00:00Z",
  ...fields,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("client service", () => {
  it("creates a client", async () => {
    vi.mocked(repo.insertClient).mockResolvedValue(client);
    await expect(createClient(supabase, userId, fields)).resolves.toBe(client);
    expect(repo.insertClient).toHaveBeenCalledWith(supabase, userId, fields);
  });

  it("updates a client by id", async () => {
    vi.mocked(repo.updateClientRow).mockResolvedValue(client);
    await expect(updateClient(supabase, userId, { id: client.id, ...fields })).resolves.toBe(
      client,
    );
    expect(repo.updateClientRow).toHaveBeenCalledWith(supabase, userId, client.id, fields);
  });

  it("throws NOT_FOUND when updating or deleting a missing client", async () => {
    vi.mocked(repo.updateClientRow).mockResolvedValue(null);
    vi.mocked(repo.deleteClientRow).mockResolvedValue(false);
    await expect(
      updateClient(supabase, userId, { id: client.id, ...fields }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteClient(supabase, userId, client.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("deletes a client", async () => {
    vi.mocked(repo.deleteClientRow).mockResolvedValue(true);
    await expect(deleteClient(supabase, userId, client.id)).resolves.toBeUndefined();
  });
});
