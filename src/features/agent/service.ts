import "server-only";

import { getClient } from "@/features/clients/queries";
import { getProject } from "@/features/projects/queries";
import type { Project } from "@/features/projects/schemas";
import { formatWeekRange, reportPeriod } from "@/features/reports/dates";
import { commitmentsFrom } from "@/features/reports/follow-ups";
import * as reportsRepo from "@/features/reports/repository";
import { dailiesToNotes } from "@/features/reports/week-dailies";
import { AppError } from "@/lib/action-result";
import { prepareWeek, type WeekPrepTools } from "@/lib/ai/week-prep-agent";
import type { SupabaseServerClient } from "@/lib/supabase/server";

import type { PrepareWeekInput, WeekPlan } from "./schemas";

export type AgentServiceDeps = { prepare?: typeof prepareWeek };

/**
 * The Friday check: the agent reads the week, last week's promises and the
 * client's profile through tools over the user's own session (RLS applies to
 * every read), then asks the VA about gaps. Read-only: nothing is stored.
 */
export async function prepareWeekPlan(
  supabase: SupabaseServerClient,
  input: PrepareWeekInput,
  deps: AgentServiceDeps = {},
): Promise<WeekPlan> {
  const prepare = deps.prepare ?? prepareWeek;
  const client = await getClient(supabase, input.clientId);
  if (!client) throw new AppError("NOT_FOUND", "That client no longer exists.");
  let project: Project | null = null;
  if (input.projectId) {
    project = await getProject(supabase, input.projectId);
    if (!project || project.clientId !== client.id) {
      throw new AppError("NOT_FOUND", "That project no longer exists. Pick another or none.");
    }
  }
  const { weekStart } = reportPeriod("weekly", input.weekStart);
  const week = { clientId: client.id, projectId: project?.id ?? null, weekStart };

  // Read once, shared by the tool and the result the form uses.
  const dailies = await reportsRepo.findWeekDailies(supabase, week);
  const dailiesNotes = dailiesToNotes(dailies);

  const tools: WeekPrepTools = {
    async readWeekDailies() {
      if (dailies.length === 0) {
        return {
          text: `No daily updates were sent for ${formatWeekRange(weekStart)}.`,
          label: "No daily updates yet this week",
        };
      }
      return {
        text: dailiesNotes,
        label: `Read ${dailies.length} daily ${dailies.length === 1 ? "update" : "updates"}`,
      };
    },
    async readLastWeekPromises() {
      const previous = await reportsRepo.findPreviousReport(supabase, {
        ...week,
        kind: "weekly",
        reportDate: weekStart,
      });
      const promises = previous ? commitmentsFrom(previous.finalContent) : [];
      if (!previous || promises.length === 0) {
        return {
          text: "There is no earlier weekly report with promises to check.",
          label: "No earlier weekly to check",
        };
      }
      return {
        text: [
          `The weekly report for ${formatWeekRange(previous.reportDate)} told the client to expect:`,
          ...promises.map((item) => `- ${item}`),
        ].join("\n"),
        label: `Checked ${promises.length} ${promises.length === 1 ? "promise" : "promises"} from ${formatWeekRange(previous.reportDate)}`,
      };
    },
    async readClientProfile() {
      return {
        text: [
          `Client: ${client.name}`,
          `Contact: ${client.contactName ?? "(not given)"}`,
          `Usual tone: ${client.tone}`,
          `Style notes: ${client.styleNotes?.trim() || "(none)"}`,
          `Project: ${project ? project.title : "(none)"}`,
          `Project description: ${project?.description?.trim() || "(none)"}`,
        ].join("\n"),
        label: `Read ${client.name}'s style notes`,
      };
    },
  };

  const result = await prepare(
    {
      clientName: client.name,
      projectTitle: project?.title ?? null,
      weekStart,
      notes: input.notes,
    },
    tools,
  );

  return {
    steps: result.steps,
    summary: result.weekSummary,
    questions: result.questions,
    dailiesNotes: dailies.length ? dailiesNotes : "",
    days: dailies.length,
  };
}
