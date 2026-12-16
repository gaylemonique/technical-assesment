# Weekwrap

Turn a week of messy notes into a client-ready end-of-week report in under a minute.

**Who it's for:** remote virtual assistants and freelancers who send each client a
Friday update. **The boring task:** rewriting scattered notes, task lists and chat
snippets into a polished report, for every client, every week.

Paste your notes → Claude drafts a structured report (summary, done, in progress,
blockers with a clear ask, next week, hours) in your client's tone → edit inline →
copy as an email or a Slack message.

For how the code is organized and the rules for changing it, see [AGENTS.md](AGENTS.md).

## What's in the app

| Page           | What you do there                                                                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Welcome**    | First visit only (no clients yet). Start a first report, or try it with sample notes.                                                                                 |
| **New report** | Pick a client (or type a new client's name on first run), step through weeks, paste notes, choose a tone, generate. A "How it works" panel explains the three steps.  |
| **Report**     | Edit the draft inline beside a live preview of what the client will read; copy it as an email or a Slack message; regenerate in another tone; see the original notes. |
| **History**    | Every report, newest first.                                                                                                                                           |
| **Clients**    | Each client's name, contact, default tone and style notes, which shape every report drafted for them.                                                                 |
| **Insights**   | Usage numbers that answer "is this actually saving time?"                                                                                                             |

### First run

There is no sign-up. A visitor gets a private guest account automatically, and the
first report creates its client in the same step: type who it's for, paste notes,
generate. Clients and reports are saved to that guest account in the browser.

## Design

Light, compact and soft, so the notes and the report stay the focus.

- **Surfaces:** an off-white page; white cards lifted by diffuse shadows instead of
  hard borders; rounded pill buttons, chips and navigation.
- **Hierarchy:** one type scale used everywhere (page title, section title, body, meta
  labels). The primary action is the only filled, accent-coloured button on a screen;
  helper content sits on quieter tinted panels.
- **Motion:** pages fade up on navigation, dialogs float in over a blurred backdrop,
  status messages fade in, controls ease their colours and shrink slightly when
  pressed, and loading placeholders shimmer. With _reduce motion_ on, movement is
  replaced by plain fades.
- **Responsive:** checked from 320px phones up to desktop. Layouts reflow rather than
  shrink (the report preview comes first on phones), and tap targets are at least
  44px.
- **Accessible:** text contrast meets WCAG AA, every control has a visible label and
  keyboard focus ring, and async status is announced with `aria-live`.

Design tokens (colours, shadows, radii, easing, type scale, animations) live in
[`src/app/globals.css`](src/app/globals.css); shared primitives are in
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

2. **Create the database.** In a Supabase project, run the SQL in
   [`supabase/migrations/`](supabase/migrations) (SQL Editor, or `supabase db push`
   with the Supabase CLI).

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
