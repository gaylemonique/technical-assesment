import { beforeEach, describe, expect, it, vi } from "vitest";

import { getClient } from "@/features/clients/queries";
import type { Client } from "@/features/clients/schemas";
import { getProject } from "@/features/projects/queries";
import type { Project } from "@/features/projects/schemas";
import { makeContent } from "@/features/reports/fixtures.test-utils";
import * as reportsRepo from "@/features/reports/repository";
import { AppError } from "@/lib/action-result";
import type { WeekPrepTools } from "@/lib/ai/week-prep-agent";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import { prepareWeekPlan } from "./service";

vi.mock("@/features/reports/repository");
vi.mock("@/features/clients/queries");
vi.mock("@/features/projects/queries");
vi.mock("@/lib/ai/week-prep-agent", () => ({ prepareWeek: vi.fn() }));

const supabase = {} as SupabaseServerClient;

const client: Client = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Acme",
  contactName: "Dana",
  tone: "friendly",
  reportKind: "weekly",
  styleNotes: "Hours at the top",
  createdAt: "2026-12-01T00:00:00Z",
};

const project: Project = {
  id: "44444444-4444-4444-8444-444444444444",
  clientId: client.id,
  title: "Website redesign",
  description: "New marketing site",
  archived: false,
  createdAt: "2026-12-02T00:00:00Z",
};

const input = { clientId: client.id, projectId: project.id, weekStart: "2026-12-17", notes: "" };

let captured: WeekPrepTools | undefined;
const prepare = vi.fn(async (_input: unknown, tools: WeekPrepTools) => {
  captured = tools;
  return {
    weekSummary: "Two dailies so far.",
    questions: [{ question: "Did the copy go out?", reason: "Promised last week" }],
    steps: [],
    model: "claude-opus-5-5",
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  captured = undefined;
  vi.mocked(getClient).mockResolvedValue(client);
  vi.mocked(getProject).mockResolvedValue(project);
  vi.mocked(reportsRepo.findWeekDailies).mockResolvedValue([
    { reportDate: "2026-12-15", content: makeContent({ accomplishments: ["Shipped the hero"] }) },
  ]);
  vi.mocked(reportsRepo.findPreviousReport).mockResolvedValue({
    kind: "weekly",
    reportDate: "2026-12-07",
    finalContent: makeContent({ nextWeek: ["Send the homepage copy to Dana"] }),
  });
});

describe("prepareWeekPlan", () => {
  it("reads the week from any day in it and returns the plan with the dailies", async () => {
    const plan = await prepareWeekPlan(supabase, input, { prepare });

    expect(reportsRepo.findWeekDailies).toHaveBeenCalledWith(supabase, {
      clientId: client.id,
      projectId: project.id,
      weekStart: "2026-12-14",
    });
    expect(prepare).toHaveBeenCalledWith(
      { clientName: "Acme", projectTitle: "Website redesign", weekStart: "2026-12-14", notes: "" },
      expect.any(Object),
    );
    expect(plan.days).toBe(1);
    expect(plan.dailiesNotes).toContain("- Shipped the hero");
    expect(plan.summary).toBe("Two dailies so far.");
    expect(plan.questions).toHaveLength(1);
  });

  it("gives the agent tools over the same client, project and week", async () => {
    await prepareWeekPlan(supabase, input, { prepare });
    const tools = captured!;

    expect((await tools.readWeekDailies()).label).toBe("Read 1 daily update");
    const promises = await tools.readLastWeekPromises();
    expect(reportsRepo.findPreviousReport).toHaveBeenCalledWith(supabase, {
      clientId: client.id,
      projectId: project.id,
      weekStart: "2026-12-14",
      kind: "weekly",
      reportDate: "2026-12-14",
    });
    expect(promises.text).toContain("- Send the homepage copy to Dana");
    const profile = await tools.readClientProfile();
    expect(profile.text).toContain("Style notes: Hours at the top");
    expect(profile.text).toContain("Project: Website redesign");
  });

  it("says plainly when there are no dailies or earlier weekly", async () => {
    vi.mocked(reportsRepo.findWeekDailies).mockResolvedValue([]);
    vi.mocked(reportsRepo.findPreviousReport).mockResolvedValue(null);
    const plan = await prepareWeekPlan(supabase, input, { prepare });
    const tools = captured!;
    expect((await tools.readWeekDailies()).label).toBe("No daily updates yet this week");
    expect((await tools.readLastWeekPromises()).label).toBe("No earlier weekly to check");
    expect(plan.dailiesNotes).toBe("");
  });

  it("rejects a project from another client", async () => {
    vi.mocked(getProject).mockResolvedValue({ ...project, clientId: "other" });
    const error = await prepareWeekPlan(supabase, input, { prepare }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect(prepare).not.toHaveBeenCalled();
  });

  it("rejects a missing client", async () => {
    vi.mocked(getClient).mockResolvedValue(null);
    const error = await prepareWeekPlan(supabase, input, { prepare }).catch((e: unknown) => e);
    expect((error as AppError).code).toBe("NOT_FOUND");
  });
});
