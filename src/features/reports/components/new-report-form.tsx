"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { WeekPrep } from "@/features/agent/components/week-prep";
import { createClientAction } from "@/features/clients/actions";
import type { Client } from "@/features/clients/schemas";
import { createProjectAction } from "@/features/projects/actions";
import { PROJECT_TITLE_MAX, type Project } from "@/features/projects/schemas";
import type { ActionError } from "@/lib/action-result";
import { cn } from "@/lib/utils";

import { generateReportAction, getWeekDailiesNotesAction } from "../actions";
import { formatWeekRange, latestWorkday, mondayOf } from "../dates";
import { KIND_OPTIONS } from "../kinds";
import { SAMPLE_NOTES } from "../sample-notes";
import {
  generateReportInputSchema,
  RAW_NOTES_MAX,
  type ReportKind,
  type ReportTone,
} from "../schemas";
import { TONE_OPTIONS } from "../tones";
import { appendNotes } from "../week-dailies";
import { DayStepper } from "./day-stepper";
import { WeekStepper } from "./week-stepper";

const NOTES_MIN = 20;
const CLIENT_NAME_MAX = 80;
// The client and project may not exist yet, so validate everything but their ids.
const draftSchema = generateReportInputSchema.omit({ clientId: true, projectId: true });
/** The project select's value for "create one from the title I type". */
const NEW_PROJECT = "new";

export function NewReportForm({
  clients,
  projects = [],
  initialNotes = "",
}: {
  clients: Client[];
  /** Every project; the form offers the selected client's active ones. */
  projects?: Project[];
  initialNotes?: string;
}) {
  const id = useId();
  const router = useRouter();
  // A client created inline shows up here before the server list revalidates.
  const [createdClient, setCreatedClient] = useState<Client | null>(null);
  const allClients =
    createdClient && !clients.some((client) => client.id === createdClient.id)
      ? [...clients, createdClient]
      : clients;

  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  // "" means no project: a general update for the client.
  const [projectId, setProjectId] = useState("");
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [projectTitleError, setProjectTitleError] = useState<string | null>(null);
  const [createdProjects, setCreatedProjects] = useState<Project[]>([]);
  const clientProjects = [...projects, ...createdProjects].filter(
    (project, index, all) =>
      project.clientId === clientId &&
      !project.archived &&
      all.findIndex((other) => other.id === project.id) === index,
  );
  // First run: no clients yet, so the user just types a name and we save it on generate.
  const [newClientName, setNewClientName] = useState("");
  const [clientNameError, setClientNameError] = useState<string | null>(null);
  const [tone, setTone] = useState<ReportTone>(clients[0]?.tone ?? "friendly");
  const [kind, setKind] = useState<ReportKind>(clients[0]?.reportKind ?? "weekly");
  // Each picker keeps its own position, so switching kinds back and forth doesn't lose it.
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [day, setDay] = useState(() => latestWorkday(new Date()));
  const [rawNotes, setRawNotes] = useState(initialNotes);
  const [notesTouched, setNotesTouched] = useState(false);
  const [error, setError] = useState<ActionError | null>(null);
  const [isPending, startTransition] = useTransition();
  const [dailiesStatus, setDailiesStatus] = useState("");
  const [isLoadingDailies, startLoadingDailies] = useTransition();

  const needsClient = allClients.length === 0;
  // On first run the project is a plain optional title; otherwise the select decides.
  const wantsNewProject = needsClient || projectId === NEW_PROJECT;
  const trimmedProjectTitle = newProjectTitle.trim();
  const values = {
    clientId,
    projectId: projectId && projectId !== NEW_PROJECT ? projectId : null,
    kind,
    reportDate: kind === "daily" ? day : weekStart,
    rawNotes,
    tone,
  };
  const trimmedClientName = newClientName.trim();
  const projectValid = needsClient
    ? trimmedProjectTitle.length <= PROJECT_TITLE_MAX
    : projectId !== NEW_PROJECT ||
      (trimmedProjectTitle.length > 0 && trimmedProjectTitle.length <= PROJECT_TITLE_MAX);
  const isValid =
    draftSchema.safeParse(values).success &&
    projectValid &&
    (needsClient
      ? trimmedClientName.length > 0 && trimmedClientName.length <= CLIENT_NAME_MAX
      : generateReportInputSchema.safeParse(values).success);
  const notesLength = rawNotes.length;
  const trimmedLength = rawNotes.trim().length;
  const notesError =
    notesLength > RAW_NOTES_MAX
      ? `That's over the ${RAW_NOTES_MAX.toLocaleString("en-US")} character limit. Trim older items.`
      : notesTouched && trimmedLength < NOTES_MIN
        ? "Add a bit more detail (20+ characters)."
        : null;

  const ids = {
    client: `${id}-client`,
    clientHint: `${id}-client-hint`,
    clientError: `${id}-client-error`,
    project: `${id}-project`,
    projectTitle: `${id}-project-title`,
    projectHint: `${id}-project-hint`,
    projectError: `${id}-project-error`,
    week: `${id}-week`,
    weekHint: `${id}-week-hint`,
    notes: `${id}-notes`,
    notesCount: `${id}-notes-count`,
    notesError: `${id}-notes-error`,
    status: `${id}-status`,
  };

  function handleClientChange(nextId: string) {
    setClientId(nextId);
    // Projects belong to one client, so a new client starts with none picked.
    setProjectId("");
    setProjectTitleError(null);
    setDailiesStatus("");
    const client = allClients.find((item) => item.id === nextId);
    if (client) {
      setTone(client.tone);
      setKind(client.reportKind);
    }
  }

  function generate() {
    if (!isValid || isPending) return;
    setError(null);
    setClientNameError(null);
    setProjectTitleError(null);
    startTransition(async () => {
      let targetClientId = clientId;
      if (needsClient) {
        const created = await createClientAction({
          name: trimmedClientName,
          contactName: "",
          tone,
          reportKind: kind,
          styleNotes: "",
        });
        if (!created.ok) {
          const nameMessage =
            created.error.code === "CONFLICT"
              ? created.error.message
              : created.error.fieldErrors?.name?.[0];
          if (nameMessage) setClientNameError(nameMessage);
          else setError(created.error);
          return;
        }
        // From here on the form behaves as if the client always existed, so a
        // failed generation can be retried without creating a duplicate.
        setCreatedClient(created.data);
        setClientId(created.data.id);
        targetClientId = created.data.id;
      }

      let targetProjectId = values.projectId;
      if (wantsNewProject && trimmedProjectTitle) {
        const created = await createProjectAction({
          clientId: targetClientId,
          title: trimmedProjectTitle,
          description: "",
        });
        if (!created.ok) {
          const titleMessage =
            created.error.code === "CONFLICT"
              ? created.error.message
              : created.error.fieldErrors?.title?.[0];
          if (titleMessage) setProjectTitleError(titleMessage);
          else setError(created.error);
          return;
        }
        // As with the client: a retry reuses this project instead of creating it again.
        setCreatedProjects((current) => [...current, created.data]);
        setProjectId(created.data.id);
        setNewProjectTitle("");
        targetProjectId = created.data.id;
      }

      const result = await generateReportAction({
        ...values,
        clientId: targetClientId,
        projectId: targetProjectId,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/reports/${result.data.id}`);
      setRawNotes("");
      setNotesTouched(false);
    });
  }

  // A weekly for an existing client and project can start from that week's dailies.
  const canUseDailies = kind === "weekly" && !needsClient && projectId !== NEW_PROJECT;

  function fillFromDailies() {
    setDailiesStatus("");
    startLoadingDailies(async () => {
      const result = await getWeekDailiesNotesAction({
        clientId,
        projectId: values.projectId,
        weekStart,
      });
      if (!result.ok) {
        setDailiesStatus(`Couldn't load the dailies. ${result.error.message}`);
        return;
      }
      const { days, notes } = result.data;
      if (days === 0) {
        setDailiesStatus(`No daily updates for ${formatWeekRange(weekStart)} yet.`);
        return;
      }
      setRawNotes((current) => appendNotes(current, notes));
      setNotesTouched(true);
      setDailiesStatus(
        `Added ${days} daily ${days === 1 ? "update" : "updates"}. Edit them freely before generating.`,
      );
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotesTouched(true);
    generate();
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-describedby={ids.status} className="space-y-5">
      <SegmentedControl
        legend="Report"
        options={KIND_OPTIONS}
        value={kind}
        onChange={setKind}
        disabled={isPending}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {needsClient ? (
          <div className="space-y-1.5">
            <Label htmlFor={ids.client}>Who is it for?</Label>
            <Input
              id={ids.client}
              value={newClientName}
              onChange={(event) => setNewClientName(event.target.value)}
              maxLength={CLIENT_NAME_MAX}
              autoComplete="organization"
              placeholder="Client name, e.g. Acme Coaching"
              aria-invalid={clientNameError ? true : undefined}
              aria-describedby={
                clientNameError ? `${ids.clientHint} ${ids.clientError}` : ids.clientHint
              }
              disabled={isPending}
              required
            />
            <FieldHint id={ids.clientHint}>Saved for next time, so it&apos;s one click.</FieldHint>
            <FieldError id={ids.clientError} message={clientNameError} />
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor={ids.client}>Client</Label>
            <Select
              id={ids.client}
              value={clientId}
              onChange={(event) => handleClientChange(event.target.value)}
              disabled={isPending}
            >
              {allClients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
            <FieldHint>
              <Link
                href="/clients"
                className="focus-ring hit-area hover:text-ink rounded-sm underline underline-offset-2"
              >
                Manage clients
              </Link>
            </FieldHint>
          </div>
        )}
        {kind === "daily" ? (
          <DayStepper
            labelId={ids.week}
            hintId={ids.weekHint}
            date={day}
            onChange={setDay}
            disabled={isPending}
          />
        ) : (
          <WeekStepper
            labelId={ids.week}
            hintId={ids.weekHint}
            weekStart={weekStart}
            onChange={(next) => {
              setWeekStart(next);
              setDailiesStatus("");
            }}
            disabled={isPending}
          />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {!needsClient && (
          <div className="space-y-1.5">
            <Label htmlFor={ids.project}>Project</Label>
            <Select
              id={ids.project}
              value={projectId}
              onChange={(event) => {
                setProjectId(event.target.value);
                setProjectTitleError(null);
                setDailiesStatus("");
              }}
              aria-describedby={ids.projectHint}
              disabled={isPending}
            >
              <option value="">No project: a general update</option>
              {clientProjects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
              <option value={NEW_PROJECT}>New project…</option>
            </Select>
            <FieldHint id={ids.projectHint}>
              Each project keeps its own history, so commitments carry over per project.
            </FieldHint>
          </div>
        )}
        {wantsNewProject && (
          <div className="space-y-1.5">
            <Label htmlFor={ids.projectTitle}>
              {needsClient ? "Project (optional)" : "Project title"}
            </Label>
            <Input
              id={ids.projectTitle}
              value={newProjectTitle}
              onChange={(event) => setNewProjectTitle(event.target.value)}
              maxLength={PROJECT_TITLE_MAX}
              placeholder="e.g. Website redesign"
              aria-invalid={projectTitleError ? true : undefined}
              aria-describedby={projectTitleError ? ids.projectError : undefined}
              disabled={isPending}
              required={!needsClient}
            />
            <FieldError id={ids.projectError} message={projectTitleError} />
          </div>
        )}
      </div>

      {canUseDailies && (
        <WeekPrep
          key={`${clientId}:${values.projectId ?? "none"}:${weekStart}`}
          clientId={clientId}
          projectId={values.projectId}
          weekStart={weekStart}
          notes={rawNotes}
          disabled={isPending}
          onApply={(notes) => {
            setRawNotes(notes);
            setNotesTouched(true);
          }}
        />
      )}

      <div className="space-y-1.5">
        {/* Wraps on a phone: with two shortcuts beside it, one line runs past the card. */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Label htmlFor={ids.notes} className="whitespace-nowrap">
            {kind === "daily" ? "Today's notes" : "This week's notes"}
          </Label>
          <div className="flex flex-wrap gap-x-4 gap-y-1 sm:justify-end">
            {canUseDailies && (
              <button
                type="button"
                onClick={fillFromDailies}
                disabled={isPending || isLoadingDailies}
                aria-busy={isLoadingDailies}
                className="focus-ring hit-area text-ink decoration-ink/30 hover:decoration-ink rounded-sm text-sm font-medium whitespace-nowrap underline underline-offset-2 disabled:opacity-50"
              >
                {isLoadingDailies ? "Loading dailies…" : "Fill from this week's dailies"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setRawNotes(SAMPLE_NOTES);
                setNotesTouched(true);
              }}
              disabled={isPending}
              className="focus-ring hit-area text-ink decoration-ink/30 hover:decoration-ink rounded-sm text-sm font-medium whitespace-nowrap underline underline-offset-2 disabled:opacity-50"
            >
              Paste sample notes
            </button>
          </div>
        </div>
        <p role="status" aria-live="polite" className="text-ink-muted text-sm empty:hidden">
          {dailiesStatus}
        </p>
        <Textarea
          id={ids.notes}
          value={rawNotes}
          onChange={(event) => setRawNotes(event.target.value)}
          onBlur={() => setNotesTouched(true)}
          rows={12}
          spellCheck
          placeholder={
            "Paste your notes as they are: bullet points, Slack snippets, half sentences.\n\nmon - inbox zero, booked Dana for the podcast\ntue - newsletter draft sent for review…"
          }
          className="min-h-48 resize-y font-[inherit] sm:min-h-64"
          aria-invalid={notesError ? true : undefined}
          aria-describedby={notesError ? `${ids.notesCount} ${ids.notesError}` : ids.notesCount}
          disabled={isPending}
        />
        <div className="flex items-start justify-between gap-4">
          <FieldError id={ids.notesError} message={notesError} />
          <p
            id={ids.notesCount}
            className={cn(
              "ml-auto text-sm tabular-nums",
              notesLength > RAW_NOTES_MAX ? "text-error font-medium" : "text-ink-muted",
            )}
          >
            {notesLength.toLocaleString("en-US")} / {RAW_NOTES_MAX.toLocaleString("en-US")}
            <span className="sr-only"> characters</span>
          </p>
        </div>
      </div>

      <SegmentedControl
        legend="Tone"
        options={TONE_OPTIONS}
        value={tone}
        onChange={setTone}
        disabled={isPending}
      />

      <div className="border-line space-y-3 border-t pt-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" loading={isPending} disabled={!isValid} className="sm:min-w-44">
            {isPending ? "Drafting…" : "Generate report"}
          </Button>
          <p id={ids.status} aria-live="polite" className="fade-in text-ink-muted text-sm">
            {isPending
              ? "Drafting your report… this usually takes 10 to 30 seconds."
              : isValid
                ? null
                : needsClient
                  ? "Add a client name and your notes to continue."
                  : projectId === NEW_PROJECT && !trimmedProjectTitle
                    ? "Give the new project a title, or pick another."
                    : "Pick a client and add your notes to continue."}
          </p>
        </div>

        {error && !isPending && (
          <Alert
            tone="error"
            title="The report wasn't generated."
            action={
              <Button variant="secondary" size="sm" onClick={generate} disabled={!isValid}>
                Try again
              </Button>
            }
          >
            {error.message}
          </Alert>
        )}
      </div>
    </form>
  );
}
