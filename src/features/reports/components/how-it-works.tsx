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
    // Secondary to the form beside it: no surface of its own, just a rule above.
    <section aria-labelledby="how-it-works" className="border-line-strong border-t pt-4">
      <h2 id="how-it-works" className="text-ink text-sm font-semibold">
        How it works
      </h2>
      <ol className="mt-4 space-y-5">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="font-display text-accent w-4 shrink-0 text-[1.375rem] leading-[1.1] font-medium"
            >
              {index + 1}
            </span>
            <div>
              <p className="text-ink text-sm font-semibold">{step.title}</p>
              <p className="text-ink-muted mt-0.5 text-sm">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
