"use client";

import { Check, ListChecks } from "lucide-react";
import { useId, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label } from "@/components/ui/field";
import type { ActionError } from "@/lib/action-result";

import { prepareWeekAction } from "../actions";
import { composeWeekNotes } from "../format";
import type { WeekPlan } from "../schemas";

type WeekPrepProps = {
  clientId: string;
  projectId: string | null;
  weekStart: string;
  notes: string;
  disabled?: boolean;
  /** Receives the notes with the week's dailies and the VA's answers added. */
  onApply: (notes: string) => void;
};

const WORKING_STEPS = [
  "Reading this week's daily updates",
  "Checking what last week's report promised",
  "Reading the client's style notes",
];

/**
 * The Friday check: before a weekly is written, an agent reads the week and asks
 * about anything the client would notice is missing. Remount it (with a `key`)
 * when the client, project or week changes, so an old plan never shows.
 */
export function WeekPrep({
  clientId,
  projectId,
  weekStart,
  notes,
  disabled,
  onApply,
}: WeekPrepProps) {
  const id = useId();
  const [plan, setPlan] = useState<WeekPlan | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [error, setError] = useState<ActionError | null>(null);
  const [applied, setApplied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function check() {
    setError(null);
    setApplied(false);
    startTransition(async () => {
      const result = await prepareWeekAction({ clientId, projectId, weekStart, notes });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPlan(result.data);
      setAnswers(result.data.questions.map(() => ""));
    });
  }

  function apply() {
    if (!plan) return;
    onApply(composeWeekNotes(notes, plan.dailiesNotes, plan.questions, answers));
    setApplied(true);
  }

  const hasSomethingToAdd =
    plan !== null &&
    ((plan.dailiesNotes.trim() !== "" && !notes.includes(plan.dailiesNotes.trim())) ||
      answers.some((answer) => answer.trim() !== ""));

  return (
    // The one tinted panel on the form: ballpoint-blue paper, so the agent step
    // reads as its own thing between the report details and the notes.
    <section
      aria-labelledby={`${id}-title`}
      className="border-accent/35 bg-accent-soft space-y-4 rounded-lg border p-4 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="space-y-1.5">
          <h3
            id={`${id}-title`}
            className="font-display text-ink text-figure flex items-center gap-2.5"
          >
            <ListChecks aria-hidden className="text-accent size-6 shrink-0" strokeWidth={1.75} />
            Friday check
          </h3>
          <p className="text-ink max-w-prose text-sm">
            An agent reads this week&apos;s dailies, what last week&apos;s report promised and the
            client&apos;s style notes, then asks about anything missing before you write.
          </p>
        </div>
        <Button
          variant={plan ? "secondary" : "primary"}
          onClick={check}
          loading={isPending}
          disabled={disabled}
          className="sm:min-w-40"
        >
          {isPending ? "Checking…" : plan ? "Check again" : "Check my week"}
        </Button>
      </div>

      <div aria-live="polite" className="space-y-4">
        {isPending && (
          <ul className="text-ink space-y-1.5 font-mono text-[0.8125rem]">
            {WORKING_STEPS.map((step) => (
              <li key={step} className="fade-in">
                {step}…
              </li>
            ))}
          </ul>
        )}

        {error && !isPending && (
          <Alert tone="error" title="The Friday check didn't finish.">
            {error.message}
          </Alert>
        )}

        {plan && !isPending && (
          <div className="fade-in border-accent/25 space-y-4 border-t pt-4">
            <ol
              aria-label="What the agent looked at"
              className="space-y-1.5 font-mono text-[0.8125rem]"
            >
              {plan.steps.map((step) => (
                <li key={step.tool} className="text-ink flex items-center gap-2">
                  <Check aria-hidden className="text-accent size-4 shrink-0" />
                  {step.label}
                </li>
              ))}
            </ol>
            <p className="text-ink font-serif text-[1.0625rem] leading-[1.55]">{plan.summary}</p>

            {plan.questions.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold">
                  <span className="marked">
                    {plan.questions.length === 1
                      ? "One thing your client may ask about:"
                      : `${plan.questions.length} things your client may ask about:`}
                  </span>
                </p>
                {plan.questions.map((item, index) => (
                  <div
                    key={item.question}
                    className="bg-surface space-y-1.5 rounded-md p-4 shadow-[var(--shadow-soft)]"
                  >
                    <Label htmlFor={`${id}-answer-${index}`}>{item.question}</Label>
                    <FieldHint id={`${id}-reason-${index}`}>{item.reason}</FieldHint>
                    <Input
                      id={`${id}-answer-${index}`}
                      value={answers[index] ?? ""}
                      onChange={(event) => {
                        const value = event.target.value;
                        setApplied(false);
                        setAnswers((current) =>
                          current.map((answer, i) => (i === index ? value : answer)),
                        );
                      }}
                      aria-describedby={`${id}-reason-${index}`}
                      placeholder="Your answer, in a line. Leave blank to skip."
                      disabled={disabled}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-ink text-sm font-semibold">Nothing missing for this week.</p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button onClick={apply} disabled={disabled || !hasSomethingToAdd || applied}>
                Add to my notes
              </Button>
              <p className="text-ink text-sm">
                {applied
                  ? "Added. Review your notes, then generate the report."
                  : plan.days > 0
                    ? `Adds ${plan.days} daily ${plan.days === 1 ? "update" : "updates"} and your answers.`
                    : "Adds your answers to the notes."}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
