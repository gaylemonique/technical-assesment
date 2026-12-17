import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

import { STEPS } from "./how-it-works";
import { RotatingHeadline } from "./rotating-headline";

/**
 * The home page's first screen on every visit. `returning` (the user already
 * has clients) swaps the first-run copy for a welcome back.
 */
export function Welcome({ returning = false }: { returning?: boolean }) {
  return (
    <section aria-labelledby="welcome-title" className="sm:pt-10">
      <div className="max-w-[40rem]">
        <p className="text-accent mb-3 text-sm font-medium">
          {returning ? "Welcome back" : "For Filipino VAs supporting US small businesses"}
        </p>
        <RotatingHeadline id="welcome-title" className="text-ink text-display" />
        <p className="text-ink-muted text-lead max-w-intro mt-5">
          Paste the notes you kept today or this week. Weekwrap turns them into a clear EOW or EOD
          report your US client can read at a glance when their day starts, ready to send by
          email or Slack.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href="/?start" className={buttonStyles({ className: "sm:min-w-52" })}>
            {returning ? "Write this week's report" : "Write my first report"}
          </Link>
          {returning ? (
            <Link href="/reports" className={buttonStyles({ variant: "ghost" })}>
              See past reports
            </Link>
          ) : (
            <Link href="/?start&sample" className={buttonStyles({ variant: "ghost" })}>
              Try it with sample notes
            </Link>
          )}
        </div>
        <p className="text-ink-muted mt-5 text-sm">
          {returning
            ? "Your clients and past reports are right where you left them."
            : "No sign-up. Your clients and reports are saved in this browser."}
        </p>
      </div>

      <ol className="mt-16 grid gap-8 sm:mt-24 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="bg-surface rounded-lg border border-transparent p-4 shadow-[var(--shadow-soft)]"
          >
            <p className="text-ink-muted text-sm tabular-nums">Step {index + 1}</p>
            <p className="text-ink text-section mt-2">{step.title}</p>
            <p className="text-ink-muted mt-1.5">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
