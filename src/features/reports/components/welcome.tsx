import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

import { STEPS } from "./how-it-works";

/** Shown on the home page until the user has saved a client (their first report creates one). */
export function Welcome() {
  return (
    <section aria-labelledby="welcome-title" className="sm:pt-10">
      <div className="max-w-[40rem]">
        <h1
          id="welcome-title"
          className="text-ink text-[clamp(2.125rem,7.5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.035em]"
        >
          Your Friday report, written in a minute.
        </h1>
        <p className="text-ink-muted mt-6 max-w-[32rem] text-lg leading-relaxed">
          Paste the notes you kept this week. Weekwrap turns them into a clear update your client
          can read at a glance, ready to send by email or Slack.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href="/?start" className={buttonStyles({ className: "sm:min-w-52" })}>
            Write my first report
          </Link>
          <Link href="/?start&sample" className={buttonStyles({ variant: "ghost" })}>
            Try it with sample notes
          </Link>
        </div>
        <p className="text-ink-muted mt-5 text-sm">
          No sign-up. Your clients and reports are saved in this browser.
        </p>
      </div>

      <ol className="mt-16 grid gap-8 sm:mt-24 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="bg-surface rounded-lg border border-transparent p-4 shadow-[var(--shadow-soft)]"
          >
            <p className="text-ink-muted text-sm tabular-nums">Step {index + 1}</p>
            <p className="text-ink mt-2 text-lg font-semibold tracking-tight">{step.title}</p>
            <p className="text-ink-muted mt-1.5">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
