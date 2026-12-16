"use client";

import { useId, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { closingLines } from "@/features/reports/format";

import { updateSettingsAction } from "../actions";
import { applyDisplay } from "../display";
import {
  SETTINGS_TEXT_MAX,
  type Density,
  type Settings,
  type SettingsInput,
  type TextSize,
  type Theme,
} from "../schemas";

const THEME_OPTIONS = [
  { value: "system", label: "Match system" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const satisfies readonly { value: Theme; label: string }[];

const TEXT_SIZE_OPTIONS = [
  { value: "standard", label: "Standard" },
  { value: "large", label: "Large" },
] as const satisfies readonly { value: TextSize; label: string }[];

const DENSITY_OPTIONS = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
] as const satisfies readonly { value: Density; label: string }[];

function toInput(settings: Settings): SettingsInput {
  return {
    displayName: settings.displayName ?? "",
    signOff: settings.signOff ?? "",
    theme: settings.theme,
    textSize: settings.textSize,
    density: settings.density,
    reduceMotion: settings.reduceMotion,
  };
}

export function SettingsForm({ settings }: { settings: Settings }) {
  const ids = {
    name: useId(),
    nameHint: useId(),
    nameError: useId(),
    signOff: useId(),
    signOffHint: useId(),
    signOffError: useId(),
    motion: useId(),
    motionHint: useId(),
    status: useId(),
  };
  const [saved, setSaved] = useState<SettingsInput>(() => toInput(settings));
  const [draft, setDraft] = useState<SettingsInput>(saved);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  function edit(patch: Partial<SettingsInput>) {
    setDraft((current) => ({ ...current, ...patch }));
    setNotice(null);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    startSaving(async () => {
      const result = await updateSettingsAction(draft);
      if (!result.ok) {
        setError(result.error.message);
        setFieldErrors(result.error.fieldErrors ?? {});
        return;
      }
      const next = toInput(result.data);
      setSaved(next);
      setDraft(next);
      applyDisplay(result.data);
      setNotice("Settings saved.");
    });
  }

  // How every copied email will end, live as the user types.
  const closing = closingLines(
    {
      clientName: "",
      contactName: null,
      kind: "weekly",
      sender: { name: draft.displayName, signOff: draft.signOff },
    },
    "Best regards",
  );

  return (
    <form onSubmit={save} noValidate aria-describedby={ids.status} className="space-y-5">
      <Card className="space-y-5">
        <div className="space-y-1">
          <CardTitle>Your name and sign-off</CardTitle>
          <p className="text-ink-muted text-sm">
            Every report you copy ends with these, as an email or a Slack message.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={ids.name}>Your name</Label>
            <Input
              id={ids.name}
              value={draft.displayName}
              onChange={(event) => edit({ displayName: event.target.value })}
              maxLength={SETTINGS_TEXT_MAX}
              autoComplete="name"
              placeholder="e.g. Sam Rivera"
              aria-invalid={fieldErrors.displayName ? true : undefined}
              aria-describedby={`${ids.nameHint} ${ids.nameError}`}
              disabled={isSaving}
            />
            <FieldHint id={ids.nameHint}>Signs the end of each report.</FieldHint>
            <FieldError id={ids.nameError} message={fieldErrors.displayName?.[0]} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={ids.signOff}>Sign-off</Label>
            <Input
              id={ids.signOff}
              value={draft.signOff}
              onChange={(event) => edit({ signOff: event.target.value })}
              maxLength={SETTINGS_TEXT_MAX}
              placeholder="Best regards"
              aria-invalid={fieldErrors.signOff ? true : undefined}
              aria-describedby={`${ids.signOffHint} ${ids.signOffError}`}
              disabled={isSaving}
            />
            <FieldHint id={ids.signOffHint}>Leave blank for &ldquo;Best regards&rdquo;.</FieldHint>
            <FieldError id={ids.signOffError} message={fieldErrors.signOff?.[0]} />
          </div>
        </div>

        <figure className="bg-surface-muted rounded-md px-4 py-3">
          <figcaption className="text-ink-muted text-caption mb-1">
            Your emails will end:
          </figcaption>
          <p className="font-serif whitespace-pre-line">{closing.join("\n")}</p>
        </figure>
      </Card>

      <Card className="space-y-5">
        <div className="space-y-1">
          <CardTitle>Display</CardTitle>
          <p className="text-ink-muted text-sm">
            How Weekwrap looks on this device and any other you use with this account.
          </p>
        </div>

        <SegmentedControl
          legend="Theme"
          options={THEME_OPTIONS}
          value={draft.theme}
          onChange={(theme) => edit({ theme })}
          disabled={isSaving}
        />
        <SegmentedControl
          legend="Text size"
          options={TEXT_SIZE_OPTIONS}
          value={draft.textSize}
          onChange={(textSize) => edit({ textSize })}
          disabled={isSaving}
        />
        <SegmentedControl
          legend="Spacing"
          options={DENSITY_OPTIONS}
          value={draft.density}
          onChange={(density) => edit({ density })}
          disabled={isSaving}
        />

        <div className="flex items-start gap-3">
          <input
            id={ids.motion}
            type="checkbox"
            checked={draft.reduceMotion}
            onChange={(event) => edit({ reduceMotion: event.target.checked })}
            aria-describedby={ids.motionHint}
            disabled={isSaving}
            className="focus-ring accent-ink mt-0.5 size-5 shrink-0 rounded-sm"
          />
          <div>
            <Label htmlFor={ids.motion}>Reduce motion</Label>
            <p id={ids.motionHint} className="text-ink-muted text-sm">
              Fades only: no sliding, scaling or shimmer. Your device&apos;s own reduce-motion
              setting is always respected too.
            </p>
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="submit" loading={isSaving} disabled={!dirty} className="sm:min-w-40">
          {isSaving ? "Saving…" : "Save settings"}
        </Button>
        <p id={ids.status} aria-live="polite" className="fade-in text-ink-muted text-sm">
          {isSaving
            ? "Saving your settings…"
            : (notice ?? (dirty ? "You have unsaved changes." : null))}
        </p>
      </div>

      {error && !isSaving && (
        <Alert tone="error" title="Your settings weren't saved.">
          {error}
        </Alert>
      )}
    </form>
  );
}
