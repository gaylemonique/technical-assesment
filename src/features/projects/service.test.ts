import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SupabaseServerClient } from "@/lib/supabase/server";

import * as repo from "./repository";
import { deleteProject, setProjectArchived, updateProject } from "./service";

vi.mock("./repository");

const supabase = {} as SupabaseServerClient;
const userId = "33333333-3333-4333-8333-333333333333";
const id = "44444444-4444-4444-8444-444444444444";

beforeEach(() => vi.resetAllMocks());

describe("project service", () => {
  it("updates only the title and description", async () => {
    vi.mocked(repo.updateProjectRow).mockResolvedValue({
      id,
      clientId: "c",
      title: "New",
      description: null,
      archived: false,
      createdAt: "",
    });
    await updateProject(supabase, userId, { id, title: "New", description: null });
    expect(repo.updateProjectRow).toHaveBeenCalledWith(supabase, userId, id, {
      title: "New",
      description: null,
    });
  });

  it("throws NOT_FOUND when the project is gone", async () => {
    vi.mocked(repo.updateProjectRow).mockResolvedValue(null);
    await expect(
      setProjectArchived(supabase, userId, { id, archived: true }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    vi.mocked(repo.deleteProjectRow).mockResolvedValue(false);
    await expect(deleteProject(supabase, userId, id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
