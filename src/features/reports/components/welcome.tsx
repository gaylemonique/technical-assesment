import { CircleAlert, CircleCheck, CircleDashed } from "lucide-react";
import Link from "next/link";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";

import { STEPS } from "./how-it-works";
import { RotatingHeadline } from "./rotating-headline";

/**
 * The home page's first screen on every visit. `returning` (the user already
 * has clients) swaps the first-run copy for a welcome back.
 *
 * In reading order it says who this is for, shows notes turning into the
 * report, and answers "why not just use a chat window?".
 */
export function Welcome({ returning = false }: { returning?: boolean }) {
  return (
    // data-welcome swaps the app nav in the header for a single Start link (globals.css).
    <div data-welcome className="space-y-16 sm:space-y-24">
      <section
        aria-labelledby="welcome-title"
        className="grid items-center gap-10 sm:pt-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14"
      >
        <div>
          <p className="text-accent mb-3 text-sm font-medium">
            {returning
              ? "Welcome back"
              : "For Filipino virtual assistants supporting US small businesses"}
          </p>
          <RotatingHeadline
            id="welcome-title"
            className="text-ink text-display lg:text-[2.75rem] xl:text-[3rem]"
          />
          <p className="text-ink-muted text-lead max-w-intro mt-5">
            Built for Filipino VAs who report to US founders, coaches and small business owners.
            Paste the notes you kept today or this week, and Weekwrap drafts the EOD or EOW report
            your client reads when their day starts.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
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

        <NotesToReport />
      </section>

      <section aria-labelledby="why-title">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div>
            <h2 id="why-title" className="text-ink text-title">
              Why not paste your notes into ChatGPT?
            </h2>
            <p className="text-ink-muted text-lead mt-3 max-w-md">
              You could, once. By next week it has forgotten what you promised this week. Weekwrap
              keeps each client&apos;s history, so every report starts from the last one.
            </p>
            <dl className="mt-8 space-y-6">
              <div>
                <dt className="text-ink text-section">It remembers each client</dt>
                <dd className="text-ink-muted mt-1 max-w-md">
                  Their tone, who the report goes to, their projects, and style notes it learns from
                  the edits you make. You set a client up once.
                </dd>
              </div>
              <div>
                <dt className="text-ink text-section">
                  Friday&apos;s weekly comes from your dailies
                </dt>
                <dd className="text-ink-muted mt-1 max-w-md">
                  Send EOD updates through the week. On Friday, an agent reads them, checks what you
                  promised last week and asks about anything missing before you write.
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <h3 className="text-ink text-section">It checks last week&apos;s promises</h3>
            <p className="text-ink-muted mt-1 max-w-xl">
              Every report ends with what you&apos;ll do next. The following report reads your new
              notes against that list, quotes the line that covers each item, and flags the ones you
              didn&apos;t mention before your client has to ask.
            </p>
            <PromiseCheckExample />
          </div>
        </div>
      </section>

      <section aria-labelledby="steps-title">
        <h2 id="steps-title" className="sr-only">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="bg-surface rounded-lg border border-transparent p-4 shadow-[var(--shadow-soft)] sm:p-5"
            >
              <p className="text-ink-muted text-sm tabular-nums">Step {index + 1}</p>
              <p className="text-ink text-section mt-2">{step.title}</p>
              <p className="text-ink-muted mt-1.5">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/**
 * The before and after, in the app's own materials: raw notes on the quiet
 * tinted surface, the report on the lifted white sheet in the serif the client
 * reads. The tinted phrase in each marks the same fact on both sides.
 */
function NotesToReport() {
  return (
    <figure className="min-w-0">
      <div className="bg-surface-muted mr-6 rounded-lg p-4 pb-12 sm:mr-12 sm:p-5 sm:pb-14">
        <p className="text-ink text-sm font-semibold">Your notes</p>
        <p className="text-ink-muted mt-2 text-sm leading-relaxed whitespace-pre-line">
          {"mon - inbox zero'd (finally), ~140 emails\n"}
          {"tue: newsletter draft to Mark for review\n"}
          {"wed. booked Austin flights (Feb 12-15)\n"}
          {"thurs - newsletter approved, goes sat 9am\n"}
          <span className="bg-accent-soft text-ink rounded-[4px] [box-decoration-break:clone] px-1 py-0.5">
            no access to Google Ads, need Mark to add me
          </span>
          {"\nnext wk: finish SOP, hotel, chase invoices"}
        </p>
      </div>

      <div className="bg-surface relative -mt-8 ml-6 rounded-md border border-transparent px-5 py-5 shadow-[var(--shadow-float)] sm:-mt-10 sm:ml-12 sm:px-7 sm:py-6">
        <p className="text-ink text-sm font-semibold">What your US client reads</p>
        <div className="text-ink mt-3 font-serif text-[1.0625rem] leading-[1.6]">
          <p>Hi Mark,</p>
          <p className="mt-3">
            A steady week: the newsletter is approved and scheduled, your inbox is clear, and the
            Austin flights are booked.
          </p>
          <p className="mt-3 font-semibold">Blockers:</p>
          <ul className="mt-1 list-disc pl-5">
            <li>
              I can&apos;t get into the Google Ads account.{" "}
              <span className="bg-accent-soft rounded-[4px] [box-decoration-break:clone] px-1 py-0.5">
                Ask: please add me as an admin.
              </span>
            </li>
          </ul>
        </div>
      </div>
      <figcaption className="text-ink-muted mt-3 text-sm">
        An example from the sample notes. Yours can be messier.
      </figcaption>
    </figure>
  );
}

const EXAMPLE_PROMISES: {
  icon: typeof CircleCheck;
  item: string;
  status: string;
  tone: BadgeTone;
  evidence: string | null;
}[] = [
  {
    icon: CircleCheck,
    item: "Finish the onboarding SOP",
    status: "Done",
    tone: "accent",
    evidence: "SOP doc finished, sent to Mark for a look",
  },
  {
    icon: CircleDashed,
    item: "Book the Austin hotel",
    status: "In progress",
    tone: "neutral",
    evidence: "hotel: sent Mark 2 options, waiting on him",
  },
  {
    icon: CircleAlert,
    item: "Chase the two November invoices",
    status: "Not in your notes",
    tone: "warning",
    evidence: null,
  },
];

/** A still of the commitments check, as it appears above a report. Not interactive. */
function PromiseCheckExample() {
  return (
    <figure className="mt-5">
      <ul className="divide-line bg-surface divide-y rounded-lg border border-transparent px-4 shadow-[var(--shadow-soft)] sm:px-5">
        {EXAMPLE_PROMISES.map((promise) => (
          <li key={promise.item} className="flex gap-2.5 py-3">
            <promise.icon aria-hidden className="text-ink mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-ink text-sm font-medium">{promise.item}</p>
              <p className="flex flex-wrap items-center gap-2">
                <Badge tone={promise.tone}>{promise.status}</Badge>
                {promise.evidence && (
                  <q className="text-ink-muted text-xs italic">{promise.evidence}</q>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <figcaption className="text-ink-muted mt-3 text-sm">
        An example. Only you see this check; it never goes into the report.
      </figcaption>
    </figure>
  );
}
