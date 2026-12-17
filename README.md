# Weekwrap

Weekwrap writes the end-of-week (EOW) and end-of-day (EOD) reports that Filipino
virtual assistants send to the US founders and small businesses they support remotely. Paste the
week's messy notes, get a client-ready report in under a minute.

**Live:** https://weekwrap.gaylemonique.dev

**Promo video (1 min):** [docs/weekwrap-promo.mp4](docs/weekwrap-promo.mp4)

## Who it's for

**Filipino general and executive virtual assistants (VAs) supporting US solo founders,
coaches and small-business owners**, usually several clients at once: inbox, calendar,
newsletters, social graphics, store admin, bookkeeping hand-offs. Their clients are
several time zones behind, are busy running the business rather than managing a VA,
and judge the work largely by the report they read at the start of their own day.

Why this group and not "VAs" in general: general VAs juggle the most clients and the
most scattered kinds of work, so their notes are the messiest and the weekly report
matters most. Specialist VAs (social media, e-commerce) are often judged on a
dashboard instead of a written report.

**The task it saves time on:** every Friday (and for many VAs, every evening), turning
scattered notes, task lists and chat snippets into a polished EOW or EOD report, once
per client. By hand that's commonly half an hour or more per client per week: unpaid
time at the end of the week.

**Why this task:** it repeats every week, has a clear before and after (notes in,
report out), and the time saved is easy to measure. That made it possible to build
the measurement in, not just the feature.

Paste your notes → Claude drafts a structured report (summary, done, in progress,
blockers with a clear ask, next steps, hours) in your client's tone → edit inline →
copy as an email or a Slack message, signed with your name.

For how the code is organized and the rules for changing it, see [AGENTS.md](AGENTS.md).

## What makes it more than a prompt

- **Friday check (an agent).** Before a weekly is written, Claude runs a tool-use loop
  over your own data: it reads the week's daily updates, what last week's report
  promised and the client's style notes, then asks you up to three questions about
  gaps the client would notice ("Did the homepage copy go to Dana?"). Your answers and
  the dailies go into the notes before the report is drafted. A chat prompt can't do
  this: it doesn't know what you promised last week.
- **Commitments check.** Each report reads what the previous one promised (next
  steps, work in progress, open blockers) and marks every item done, in progress or
  not mentioned, quoting your notes as evidence. Anything you forgot is one click
  away from the next plan.
- **Projects.** Group a client's work into titled projects ("Website redesign",
  "Q1 newsletter"). Each project keeps its own history, so commitments carry over
  per project, and the AI gets the project's description as context.
- **Daily or weekly.** End-of-day updates step through workdays and check the
  previous day; weekly reports check the previous week. A weekly can start from
  that week's dailies ("Fill from this week's dailies"), so Friday's report writes
  itself from what you already sent.
- **Learn from edits.** Weekwrap compares its drafts with what you actually sent and
  suggests style notes for the client ("Lead with hours", "No exclamation marks").
  You choose which to keep.
- **Your client's voice.** Per-client tone and style notes shape every draft.

## What's in the app

| Page           | What you do there                                                                                                                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Welcome**    | Opens at the start of each visit (the logo brings it back). Start a report, or try it with sample notes.                                                                                                    |
| **New report** | Choose weekly or daily, pick a client and optionally a project (or create either inline), step through weeks or workdays, paste notes (or fill a weekly from that week's dailies), choose a tone, generate. |
| **Report**     | Edit the draft beside a live preview; review last time's commitments; copy as an email or a Slack message; regenerate in another tone; see the original notes.                                              |
| **History**    | Every report, newest first, with its client, project and period.                                                                                                                                            |
| **Clients**    | Each client's contact, usual report (daily or weekly), default tone and style notes; its projects (add, edit, archive, delete); and "Learn from edits".                                                     |
| **Insights**   | Usage numbers that answer "is this actually saving time?"                                                                                                                                                   |
| **Settings**   | Your name and sign-off for copied messages, a colour palette, text size, spacing and reduced motion. The header's sun/moon button switches light and dark; theme and palette save as soon as you pick.      |

### First run

There is no sign-up. A visitor gets a private guest account automatically, and the
first report creates its client (and, optionally, a project) in the same step: type
who it's for, paste notes, generate. Everything is saved to that guest account in
the browser.

## What I cut, and why

The rule: if it didn't make the VA's EOW report faster or more trustworthy, it waited.

| Cut                                                   | Why                                                                                                                                                                                                                               |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sending the email or Slack message for you            | The VA's name is on every report, so the VA presses send. It also avoids asking for inbox or Slack access on day one.                                                                                                             |
| Pulling notes from Slack, Asana, ClickUp or calendars | Every client uses a different stack. Pasting works with all of them; integrations come once real usage shows which tools matter. The Friday check already reads what matters most: the VA's own dailies and last week's promises. |
| Real sign-up and login                                | Guest accounts make it one click to try. Row-level security is already per user, so email sign-in is a small addition.                                                                                                            |
| Team accounts and a client portal                     | One VA, several clients, is the core case. Sharing adds permission work before the single-VA loop is proven.                                                                                                                      |
| Time tracking and invoicing                           | VAs already use tools for that. Weekwrap only reports the hours line the VA writes in their notes.                                                                                                                                |
| A mobile app                                          | Reports get written at a desk at the end of the day or week. The site works on a phone.                                                                                                                                           |
| Letting the Friday check act on its own               | It only reads and asks. The VA decides what goes into the notes, so there is nothing to undo.                                                                                                                                     |

## How I'd know it's working

The Insights page is built from usage events recorded from day one: reports generated
and copied, median drafting time, regenerations, and the share of copied reports sent
without edits.

| Question                  | Signal                                                                  | Good looks like                                                                               |
| ------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Does it save time?        | Paste-to-copy time vs. writing the report by hand                       | Under 5 minutes, against half an hour or more                                                 |
| Is the draft trusted?     | Share of reports copied, and copied unedited                            | Most drafts copied; the unedited share rises as Learn from edits picks up each client's style |
| Is the draft good enough? | Regenerations per report                                                | Falling over time                                                                             |
| Do VAs come back?         | A report for the same client the next week                              | Weekly use, per client                                                                        |
| Does the client notice?   | Fewer "what about X?" replies; missed commitments caught before sending | Asked directly in a pilot                                                                     |

Next step: a two-week pilot with five Filipino general VAs with US clients, comparing their Friday reporting
time before and after. If VAs generate drafts but stop copying them, the draft isn't
trusted, and that's the first thing to fix.

## Design

Compact and soft, so the notes and the report stay the focus.

- **Surfaces:** a quiet page with cards lifted by diffuse shadows instead of hard
  borders; rounded pill buttons, chips and navigation.
- **Light, dark and palettes:** every colour is a token with a light and a dark value.
  Mono (black and white) is the default; Ocean, Teal, Forest, Plum, Pink and Ember swap
  the accent (buttons, the active nav pill, selected options, focus rings). Every
  palette keeps text at 4.5:1 contrast or more in both themes.
- **Hierarchy:** one type scale used everywhere (page title, section title, body, meta
  labels). The primary action is the only filled, accent-coloured button on a screen;
  helper content sits on quieter tinted panels.
- **Motion:** pages fade up on navigation, dialogs float in over a blurred backdrop,
  status messages fade in, controls ease their colours and shrink slightly when
  pressed, and loading placeholders shimmer. With _reduce motion_ on (in Settings or
  the OS), movement is replaced by plain fades.
- **Responsive:** checked from 320px phones up to desktop. Layouts reflow rather than
  shrink (the report preview comes first on phones), and tap targets are at least
  44px.
- **Accessible:** text contrast meets WCAG AA, every control has a visible label and
  keyboard focus ring, and async status is announced with `aria-live`.

Design tokens (colours, palettes, shadows, radii, easing, type scale, animations)
live in [`src/app/globals.css`](src/app/globals.css); shared primitives are in
[`src/components/ui`](src/components/ui).

The UI design skills used to build it (`emil-design-eng`, `apple-design`, `better-ui`,
`ui-ux-pro-max`, all MIT) are vendored in [`.claude/skills`](.claude/skills) so coding
agents working in this repo apply the same rules.

## Setup

Requirements: Node.js 22+, a Supabase project, an Anthropic API key.

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create the database.** In a Supabase project, run every file in
   [`supabase/migrations/`](supabase/migrations) in filename order (SQL Editor, or
   `supabase db push` with the Supabase CLI). Later migrations add follow-ups, daily
   reports, settings, projects and palettes, so a database missing one shows errors
   like `column reports.kind does not exist` or `permission denied for table …`.

3. **Enable guest accounts.** Supabase Dashboard → Authentication → Sign In /
   Providers → turn on **Allow anonymous sign-ins**. Every visitor gets a private
   guest account automatically; no sign-up form.

4. **Configure environment variables.** Copy `.env.example` to `.env.local` and fill in:

   | Variable                               | Where to find it                                     |
   | -------------------------------------- | ---------------------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Supabase → Project Settings → API → Project URL      |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → Publishable |
   | `ANTHROPIC_API_KEY`                    | Anthropic Console → API Keys (server-only)           |
   | `ANTHROPIC_MODEL` (optional)           | Defaults to `claude-opus-5-5`                        |

5. **Run it**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Scripts

| Command          | What it does                      |
| ---------------- | --------------------------------- |
| `npm run dev`    | Dev server with Turbopack         |
| `npm run check`  | Lint + typecheck + tests          |
| `npm test`       | Unit and component tests (Vitest) |
| `npm run build`  | Production build                  |
| `npm run format` | Format with Prettier              |

## Deployment

The live site runs on Vercel from the `main` branch: every merge to `main` deploys
to https://weekwrap.gaylemonique.dev (a CNAME on the domain's DNS points the
`weekwrap` subdomain at Vercel). Set the same environment variables as above in the
Vercel project, and apply any new migration to the production Supabase project
**before** merging code that uses it.
