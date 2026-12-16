# Weekwrap

Turn a week of messy notes into a client-ready end-of-week report in under a minute.

**Who it's for:** remote virtual assistants and freelancers who send each client a
Friday update. **The boring task:** rewriting scattered notes, task lists and chat
snippets into a polished report, for every client, every week.

Paste your notes → Claude drafts a structured report (summary, done, in progress,
blockers with a clear ask, next week, hours) in your client's tone → edit inline →
copy as an email or a Slack message.

> Full product write-up, architecture and decisions are added as the MVP lands.
> For how the code is organized and the rules for changing it, see [AGENTS.md](AGENTS.md).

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
