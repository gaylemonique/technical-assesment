"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { z } from "zod";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { KIND_OPTIONS } from "@/features/reports/kinds";
import type { ReportKind, ReportTone } from "@/features/reports/schemas";
import { TONE_OPTIONS } from "@/features/reports/tones";

import { createClientAction, updateClientAction } from "../actions";
import { clientInputSchema, type Client } from "../schemas";

type FieldErrors = Partial<Record<"name" | "contactName" | "tone" | "styleNotes", string>>;

type ClientFormProps = {
  /** Edit this client; omit to create a new one. */
  client?: Client;
  onSaved?: (client: Client) => void;
  onCancel?: () => void;
  submitLabel?: string;
};

export function ClientForm({ client, onSaved, onCancel, submitLabel }: ClientFormProps) {
  const id = useId();
  const [name, setName] = useState(client?.name ?? "");
  const [contactName, setContactName] = useState(client?.contactName ?? "");
  const [tone, setTone] = useState<ReportTone>(client?.tone ?? "friendly");
  const [reportKind, setReportKind] = useState<ReportKind>(client?.reportKind ?? "weekly");
  const [styleNotes, setStyleNotes] = useState(client?.styleNotes ?? "");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const ids = {
    name: `${id}-name`,
    nameError: `${id}-name-error`,
    contact: `${id}-contact`,
    contactError: `${id}-contact-error`,
    notes: `${id}-notes`,
    notesHint: `${id}-notes-hint`,
    notesError: `${id}-notes-error`,
  };

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = { name, contactName, tone, reportKind, styleNotes };
    const parsed = clientInputSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(firstErrors(z.flattenError(parsed.error).fieldErrors));
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    startTransition(async () => {
      const result = client
        ? await updateClientAction({ id: client.id, ...values })
        : await createClientAction(values);

      if (!result.ok) {
        if (result.error.code === "CONFLICT") {
          setFieldErrors({ name: result.error.message });
        } else {
          setFieldErrors(firstErrors(result.error.fieldErrors ?? {}));
          setFormError(result.error.message);
        }
        return;
      }

      if (!client) {
        setName("");
        setContactName("");
        setStyleNotes("");
      }
      onSaved?.(result.data);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={ids.name}>Client name</Label>
          <Input
            id={ids.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            autoComplete="organization"
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? ids.nameError : undefined}
            disabled={isPending}
            required
          />
          <FieldError id={ids.nameError} message={fieldErrors.name} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={ids.contact}>
            Contact name <span className="text-ink-muted font-normal">(optional)</span>
          </Label>
          <Input
            id={ids.contact}
            value={contactName}
            onChange={(event) => setContactName(event.target.value)}
            maxLength={80}
            autoComplete="name"
            placeholder="Who the report greets, e.g. Mark"
            aria-invalid={fieldErrors.contactName ? true : undefined}
            aria-describedby={fieldErrors.contactName ? ids.contactError : undefined}
            disabled={isPending}
          />
          <FieldError id={ids.contactError} message={fieldErrors.contactName} />
        </div>
      </div>

      <SegmentedControl
        legend="Usual report"
        options={KIND_OPTIONS}
        value={reportKind}
        onChange={setReportKind}
        disabled={isPending}
      />

      <SegmentedControl
        legend="Default tone"
        options={TONE_OPTIONS}
        value={tone}
        onChange={setTone}
        disabled={isPending}
      />

      <div className="space-y-1.5">
        <Label htmlFor={ids.notes}>
          Style notes <span className="text-ink-muted font-normal">(optional)</span>
        </Label>
        <Textarea
          id={ids.notes}
          value={styleNotes}
          onChange={(event) => setStyleNotes(event.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="e.g. Likes bullet points, wants hours at the top, never mention other clients."
          aria-invalid={fieldErrors.styleNotes ? true : undefined}
          aria-describedby={
            fieldErrors.styleNotes ? `${ids.notesHint} ${ids.notesError}` : ids.notesHint
          }
          disabled={isPending}
        />
        <FieldHint id={ids.notesHint}>
          Weekwrap follows these every time it drafts for this client.
        </FieldHint>
        <FieldError id={ids.notesError} message={fieldErrors.styleNotes} />
      </div>

      {formError && <Alert tone="error" title={formError} />}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={isPending}>
          {isPending ? "Saving…" : (submitLabel ?? (client ? "Save changes" : "Add client"))}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

function firstErrors(errors: Record<string, string[] | undefined>): FieldErrors {
  const result: FieldErrors = {};
  for (const [key, messages] of Object.entries(errors)) {
    if (messages?.[0]) result[key as keyof FieldErrors] = messages[0];
  }
  return result;
}
