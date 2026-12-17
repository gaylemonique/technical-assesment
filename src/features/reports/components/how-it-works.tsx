export const STEPS = [
  {
    title: "Paste your notes",
    body: "Messy is fine: bullet points, Slack snippets, half sentences.",
  },
  {
    title: "Review the draft",
    body: "Fix any line. The preview shows exactly what your client will read.",
  },
  {
    title: "Copy and send",
    body: "Copy it as an email or a Slack message. Nothing is sent for you.",
  },
] as const;

export function HowItWorks() {
  return (
    // Secondary to the form beside it: a tinted panel with no shadow.
    <section aria-labelledby="how-it-works" className="bg-surface-muted rounded-lg p-4 sm:p-5">
      <h2 id="how-it-works" className="text-ink text-sm font-semibold">
        How it works
      </h2>
      <ol className="mt-4 space-y-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="bg-surface text-ink-muted flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums shadow-[var(--shadow-border)]"
            >
              {index + 1}
            </span>
            <div>
              <p className="text-ink text-sm font-medium">{step.title}</p>
              <p className="text-ink-muted mt-0.5 text-sm">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
