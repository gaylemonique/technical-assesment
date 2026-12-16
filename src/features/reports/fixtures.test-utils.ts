import type { Report, ReportContent } from "./schemas";

export function makeContent(overrides: Partial<ReportContent> = {}): ReportContent {
  return {
    subject: "Week of Dec 14 – Update for Acme",
    summary: "Busy week: inbox cleared and the launch email is drafted.",
    accomplishments: ["Cleared the support inbox", "Booked travel for the offsite"],
    inProgress: ["Drafting the launch email"],
    blockers: [{ issue: "No access to Mailchimp", ask: "Please add me as an editor" }],
    nextWeek: ["Send the launch email"],
    hoursWorked: 12.5,
    ...overrides,
  };
}

export function makeReport(overrides: Partial<Report> = {}): Report {
  const content = makeContent();
  return {
    id: "11111111-1111-4111-8111-111111111111",
    clientId: "22222222-2222-4222-8222-222222222222",
    clientName: "Acme",
    projectId: null,
    projectTitle: null,
    kind: "weekly",
    weekStart: "2026-12-14",
    reportDate: "2026-12-14",
    rawNotes: "mon: inbox zero. tue: travel booked. mailchimp access still missing",
    tone: "friendly",
    generatedContent: content,
    finalContent: content,
    followUps: [],
    model: "claude-opus-5-5",
    generationMs: 4200,
    copiedAt: null,
    createdAt: "2026-12-16T10:00:00Z",
    updatedAt: "2026-12-16T10:00:00Z",
    ...overrides,
  };
}
