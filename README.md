# Weekwrap

Turn messy work notes into a client-ready update in under a minute: a Friday
report for the week, or an end-of-day update for today.

**Live:** https://weekwrap.gaylemonique.dev

**Who it's for:** remote virtual assistants and freelancers who report to clients
on several pieces of work. **The boring task:** rewriting scattered notes, task lists
and chat snippets into a polished update, for every client and project, every week
(or every day).

Paste your notes → Claude drafts a structured report (summary, done, in progress,
blockers with a clear ask, next steps, hours) in your client's tone → edit inline →
copy as an email or a Slack message, signed with your name.

For how the code is organized and the rules for changing it, see [AGENTS.md](AGENTS.md).

## What makes it more than a prompt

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
