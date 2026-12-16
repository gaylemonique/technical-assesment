"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, FieldHint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ClientForm } from "@/features/clients/components/client-form";
import type { Client } from "@/features/clients/schemas";
import type { ActionError } from "@/lib/action-result";
import { cn } from "@/lib/utils";

import { generateReportAction } from "../actions";
import { formatWeekRange, mondayOf, parseIsoDate } from "../dates";
import { SAMPLE_NOTES } from "../sample-notes";
import { generateReportInputSchema, RAW_NOTES_MAX, type ReportTone } from "../schemas";
import { TONE_OPTIONS } from "../tones";

const NOTES_MIN = 20;

export function NewReportForm({ clients }: { clients: Client[] }) {
  const id = useId();
  const router = useRouter();
  // A client created inline shows up here before the server list revalidates.
  const [createdClient, setCreatedClient] = useState<Client | null>(null);
  const allClients =
    createdClient && !clients.some((client) => client.id === createdClient.id)
      ? [...clients, createdClient]
      : clients;

  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [tone, setTone] = useState<ReportTone>(clients[0]?.tone ?? "friendly");
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [rawNotes, setRawNotes] = useState("");
  const [notesTouched, setNotesTouched] = useState(false);
  const [error, setError] = useState<ActionError | null>(null);
  const [isPending, startTransition] = useTransition();

  if (allClients.length === 0) {
    return (
      <Card aria-labelledby={`${id}-first-client`}>
        <h2 id={`${id}-first-client`} className="text-lg font-semibold">
          First, who is the report for?
        </h2>
        <p className="text-ink-muted mt-1 mb-6 max-w-prose">
          Add the client you send Friday updates to. You can add more later.
        </p>
        <ClientForm
          submitLabel="Add client and continue"
          onSaved={(client) => {
            setCreatedClient(client);
            setClientId(client.id);
            setTone(client.tone);
          }}
        />
      </Card>
    );
  }

  const values = { clientId, weekStart, rawNotes, tone };
  const isValid = generateReportInputSchema.safeParse(values).success;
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
    week: `${id}-week`,
    weekHint: `${id}-week-hint`,
    notes: `${id}-notes`,
    notesCount: `${id}-notes-count`,
    notesError: `${id}-notes-error`,
    status: `${id}-status`,
  };

  function handleClientChange(nextId: string) {
    setClientId(nextId);
    const client = allClients.find((item) => item.id === nextId);
    if (client) setTone(client.tone);
  }

  function handleWeekChange(value: string) {
    // Reports cover a Monday-to-Friday week, so snap any picked day to its Monday.
    if (value) setWeekStart(mondayOf(parseIsoDate(value)));
  }

  function generate() {
    if (!isValid || isPending) return;
    setError(null);
    startTransition(async () => {
      const result = await generateReportAction(values);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/reports/${result.data.id}`);
      setRawNotes("");
      setNotesTouched(false);
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotesTouched(true);
    generate();
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-describedby={ids.status} className="space-y-7">
      <div className="grid gap-5 sm:grid-cols-2">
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
              className="focus-ring hover:text-ink rounded-sm underline underline-offset-2"
            >
              Manage clients
            </Link>
          </FieldHint>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={ids.week}>Week</Label>
          <Input
            id={ids.week}
            type="date"
            value={weekStart}
            onChange={(event) => handleWeekChange(event.target.value)}
            aria-describedby={ids.weekHint}
            disabled={isPending}
            required
            suppressHydrationWarning
          />
          <FieldHint id={ids.weekHint} suppressHydrationWarning>
            {formatWeekRange(weekStart)}
          </FieldHint>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-4">
          <Label htmlFor={ids.notes}>This week&apos;s notes</Label>
          <button
            type="button"
            onClick={() => {
              setRawNotes(SAMPLE_NOTES);
              setNotesTouched(true);
            }}
            disabled={isPending}
            className="focus-ring text-accent rounded-sm text-sm font-medium underline-offset-2 hover:underline disabled:opacity-50"
          >
            Paste sample notes
          </button>
        </div>
        <Textarea
          id={ids.notes}
          value={rawNotes}
          onChange={(event) => setRawNotes(event.target.value)}
          onBlur={() => setNotesTouched(true)}
          rows={14}
          spellCheck
          placeholder={
            "Paste your notes as they are: bullet points, Slack snippets, half sentences.\n\nmon - inbox zero, booked Dana for the podcast\ntue - newsletter draft sent for review…"
          }
          className="min-h-72 resize-y font-[inherit] text-[0.9375rem]"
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
              notesLength > RAW_NOTES_MAX ? "text-danger font-medium" : "text-ink-muted",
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

      <div className="border-line space-y-4 border-t pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" loading={isPending} disabled={!isValid} className="sm:min-w-44">
            {isPending ? "Drafting…" : "Generate report"}
          </Button>
          <p id={ids.status} aria-live="polite" className="text-ink-muted text-sm">
            {isPending
              ? "Drafting your report… this usually takes 10 to 30 seconds."
              : isValid
                ? null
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
