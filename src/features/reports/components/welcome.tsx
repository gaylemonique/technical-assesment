import { Check, CircleAlert, CircleDashed } from "lucide-react";
import Link from "next/link";

import { buttonStyles } from "@/components/ui/button";

import { STEPS } from "./how-it-works";
import { RotatingHeadline } from "./rotating-headline";

/**
 * The home page's first screen on every visit. `returning` (the user already
 * has clients) swaps the first-run copy for a welcome back.
 *
 * It has three jobs, in reading order: say who this is for, show notes turning
 * into the report, and answer "why not just use a chat window?".
 */
export function Welcome({ returning = false }: { returning?: boolean }) {
  return (
    <div className="space-y-20 sm:space-y-28">
      <section
        aria-labelledby="welcome-title"
        className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-4"
      >
        <div>
          <RotatingHeadline id="welcome-title" className="text-ink text-display" />
          <p className="text-ink text-lead max-w-intro mt-6">
            {returning ? "Welcome back. " : ""}
            Weekwrap is for Filipino virtual assistants who report to US founders and small business
            owners. Paste the notes you kept today or this week, and it drafts the EOD or EOW report
            your client reads when their day starts.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/?start" className={buttonStyles({ className: "sm:min-w-52" })}>
              {returning ? "Write this week's report" : "Write my first report"}
            </Link>
            {returning ? (
              <Link href="/reports" className={buttonStyles({ variant: "secondary" })}>
                See past reports
              </Link>
            ) : (
              <Link href="/?start&sample" className={buttonStyles({ variant: "secondary" })}>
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

        <NotesToReport />
      </section>

      <section aria-labelledby="why-title" className="border-line-strong border-t pt-10 sm:pt-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div>
            <h2 id="why-title" className="font-display text-ink text-title">
              Why not paste your notes into ChatGPT?
            </h2>
            <p className="text-ink-muted text-lead mt-4 max-w-md">
              You could, once. By next week it has forgotten what you promised this week. Weekwrap
              keeps each client&apos;s history, so every report starts from the last one.
            </p>
            <dl className="mt-10 space-y-7">
              <div>
                <dt className="text-ink text-section">It remembers each client</dt>
                <dd className="text-ink-muted mt-1.5 max-w-md">
                  Their tone, who the report goes to, their projects, and style notes it learns from
                  the edits you make. You set a client up once.
                </dd>
              </div>
              <div>
                <dt className="text-ink text-section">
                  Friday&apos;s weekly comes from your dailies
                </dt>
                <dd className="text-ink-muted mt-1.5 max-w-md">
                  Send EOD updates through the week. On Friday, one click fills the weekly&apos;s
                  notes from them.
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="text-ink text-section">It checks last week&apos;s promises</h3>
            <p className="text-ink-muted mt-1.5 max-w-xl">
              Every report ends with what you&apos;ll do next. The following report reads your new
              notes against that list, quotes the line that covers each item, and flags the ones you
              didn&apos;t mention before your client has to ask.
            </p>
            <PromiseCheckExample />
          </div>
        </div>
      </section>

      <section aria-labelledby="steps-title" className="border-line-strong border-t pt-10">
        <h2 id="steps-title" className="text-ink text-section">
          From notes to sent, in three steps
        </h2>
        <ol className="mt-6 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden
                className="font-display text-accent text-figure w-6 shrink-0 leading-none"
              >
                {index + 1}
              </span>
              <div>
                <p className="text-ink font-semibold">{step.title}</p>
                <p className="text-ink-muted mt-1">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/**
 * The before and after: sample notes on the yellow pad, and the report drafted
 * from them on a clean sheet. One highlighter pass ties a buried problem in the
 * notes to the clear ask it becomes (the only motion on the page).
 */
function NotesToReport() {
  return (
    <figure className="min-w-0">
      <div>
        <div className="mr-6 -rotate-[1.2deg] sm:mr-14">
          <p className="text-ink-muted mb-2 text-sm font-semibold">Your notes</p>
          <pre className="pad text-ink overflow-hidden rounded-sm break-words whitespace-pre-wrap shadow-[var(--shadow-float)]">
            {"mon - inbox zero'd (finally), ~140 emails\n"}
            {"tue: newsletter draft to Mark for review\n"}
            {"wed. booked Austin flights (Feb 12-15)\n"}
            {"thurs - newsletter approved, goes sat 9am\n"}
            <span className="demo-mark">no access to Google Ads, need Mark to add me</span>
            {"\nnext wk: finish SOP, hotel, chase invoices\n\n\n"}
          </pre>
        </div>

        <div className="relative z-10 -mt-12 ml-6 sm:ml-16">
          <p className="text-ink-muted bg-paper mb-0 inline-block rounded-t-sm px-2 py-1 text-sm font-semibold">
            What your US client reads
          </p>
          <div className="bg-surface text-ink rounded-sm px-6 py-5 font-serif text-[1.0625rem] leading-[1.55] shadow-[var(--shadow-float)] sm:px-7">
            <p>Hi Mark,</p>
            <p className="mt-3">
              A steady week: the newsletter is approved and scheduled, your inbox is clear, and the
              Austin flights are booked.
            </p>
            <p className="mt-4 font-semibold">Accomplishments:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>Newsletter approved and scheduled for Saturday, 9:00 AM EST</li>
              <li>Booked flights for the Austin conference, Feb 12 to 15</li>
            </ul>
            <p className="mt-4 font-semibold">Blockers:</p>
            <ul className="mt-1 list-disc pl-5">
              <li>
                I can&apos;t get into the Google Ads account.{" "}
                <span className="demo-mark demo-mark-late">Ask: please add me as an admin.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <figcaption className="text-ink-muted mt-4 text-sm">
        An example from the sample notes. Your notes can be messier.
      </figcaption>
    </figure>
  );
}

const EXAMPLE_PROMISES = [
  {
    icon: Check,
    item: "Finish the onboarding SOP",
    status: "Done",
    evidence: "SOP doc finished, sent to Mark for a look",
    flagged: false,
  },
  {
    icon: CircleDashed,
    item: "Book the Austin hotel",
    status: "In progress",
    evidence: "hotel: sent Mark 2 options, waiting on him",
    flagged: false,
  },
  {
    icon: CircleAlert,
    item: "Chase the two November invoices",
    status: "Not in your notes",
    evidence: null,
    flagged: true,
  },
] as const;

/** A still of the commitments check, as it appears beside a report. Not interactive. */
function PromiseCheckExample() {
  return (
    <figure className="mt-6">
      <div className="bg-surface rounded-lg px-5 py-2 shadow-[var(--shadow-float)] sm:px-6">
        <ul className="divide-line divide-y">
          {EXAMPLE_PROMISES.map((promise) => (
            <li key={promise.item} className="flex gap-3 py-3.5">
              <promise.icon
                aria-hidden
                className={
                  promise.flagged
                    ? "text-ink mt-1 size-4 shrink-0"
                    : "text-accent mt-1 size-4 shrink-0"
                }
              />
              <div className="min-w-0 flex-1">
                <p className="text-ink font-semibold">{promise.item}</p>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                  <span className={promise.flagged ? "marked font-semibold" : "text-ink-muted"}>
                    {promise.status}
                  </span>
                  {promise.evidence && (
                    <q className="text-ink-muted font-mono text-[0.8125rem]">{promise.evidence}</q>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="text-ink-muted mt-3 text-sm">
        An example. Only you see this check; it never goes into the report.
      </figcaption>
    </figure>
  );
}
