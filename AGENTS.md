# AGENTS.md

Instructions for AI coding agents (and humans) working in this repo. Read this
before changing code. `README.md` covers the product; this file covers how the
code is organized and the rules for changing it.

## What this is

**Weekwrap** turns a Filipino virtual assistant's messy notes into the client-ready
report they send to a US client (a solo founder, coach or small-business owner): a weekly end-of-week (EOW) report or a daily
end-of-day (EOD) update, for a client or one of the client's projects. Paste notes → Claude returns a structured report and checks last time's
commitments → edit inline → copy as email or Slack text, signed from Settings.
Usage events feed an Insights page that answers "is this actually saving time?".

Live at https://weekwrap.gaylemonique.dev (Vercel, deploys from `main`).

**Who it's for:** Filipino general and executive VAs supporting US solo founders,
coaches and small-business owners, usually several at once. Every word of copy, every sample and the AI prompts are
written for that user and their client (in the US, several time zones behind, busy running
the business, reading the report at the start of their day). Don't generalize the product to "anyone who
reports to clients": new features must make the VA's EOW/EOD report faster or more
trustworthy.

### Domain

| Concept      | Meaning                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client       | Who the reports are for. Has a tone, style notes and a usual report kind (`weekly` or `daily`).                                                                           |
| Project      | A titled piece of work for one client, with an optional description given to the AI. Can be archived. Optional on a report.                                               |
| Report       | One `kind` (`weekly`/`daily`) for one `report_date` (a weekly's Monday, or a daily's day), optionally about one project.                                                  |
| Follow-ups   | The previous report's commitments (same client and project) and whether this report's notes cover them.                                                                   |
| Friday check | Before a weekly, an agent (`features/agent`) reads the week's dailies, last report's commitments and style notes, then asks the VA about gaps; answers go into the notes. |
| Settings     | Per user: sign-off name and line, theme, palette, text size, density, reduced motion.                                                                                     |

## Stack

| Layer      | Choice                                                                |
| ---------- | --------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Server Components, Server Actions, Turbopack) |
| Language   | TypeScript (strict)                                                   |
| UI         | React 19, Tailwind CSS v4, lucide-react icons                         |
| Validation | Zod v4: one schema per boundary, types inferred from it               |
| AI         | Anthropic SDK (`@anthropic-ai/sdk`), structured outputs               |
| Database   | Supabase Postgres with row-level security                             |
| Auth       | Supabase anonymous sign-in (automatic guest accounts)                 |
| Tests      | Vitest + Testing Library (jsdom)                                      |

## Commands

```bash
npm run dev           # start dev server at http://localhost:3000
npm run check         # lint + typecheck + tests (run before every commit)
npm run lint
npm run typecheck     # next typegen && tsc --noEmit
npm test              # vitest run
npm run test:watch
npm run format        # prettier --write .
npm run build
```

Setup: copy `.env.example` to `.env.local` and fill it in. The app needs a
Supabase project with every migration in `supabase/migrations/` applied (in filename
order) and **Anonymous sign-ins enabled** (Dashboard → Authentication → Sign In /
Providers).

## Project structure

```
src/
  app/                    Routes only: pages, layouts, loading/error states.
                          Thin: fetch via feature queries, render feature components.
  features/<feature>/     Everything for one domain area (reports, clients, projects,
                          settings, onboarding, agent):
    schemas.ts            Zod schemas + domain types. The contract for the feature.
    actions.ts            "use server" actions: the UI's only write path.
    service.ts            Use cases / business rules (server-only).
    queries.ts            Read functions for Server Components (server-only).
    repository.ts         Supabase row access and row↔domain mapping (server-only).
    format.ts             Pure helpers (no I/O).
    components/           UI specific to this feature.
  components/ui/          Generic, reusable UI primitives (Button, Textarea, ...).
  lib/
    ai/                   Claude client, report prompt, style learner, the Friday
                          agent's tool loop (week-prep-agent.ts), error mapping.
    supabase/             Clients (server, session refresh), auth helper, DB types.
    action-result.ts      ActionResult type, AppError, error → result mapping.
    env.ts                Server env, validated with Zod (server-only).
    public-env.ts         NEXT_PUBLIC_* env, validated with Zod.
  proxy.ts                Next 16 proxy (formerly middleware): refreshes the
                          Supabase session and creates guest accounts.
supabase/migrations/      SQL migrations: the source of truth for the schema.
```

### Request flow

```
Client component ──► server action (actions.ts)
                       1. zod.parse(untrusted input)
                       2. createSupabaseServerClient() + requireUserId()
                       3. service function
                       4. revalidatePath(...)
                       5. return ActionResult (never throw to the client)
                     service.ts ──► repository.ts ──► Supabase (RLS)
                                └─► lib/ai ──► Claude API
Server component ──► queries.ts ──► repository.ts ──► Supabase (RLS)
```

## Rules

**Boundaries**

- Validate every untrusted input with the feature's Zod schema at the action
  boundary. Never trust client-provided `userId`; derive it with `requireUserId`.
- Server-only modules start with `import "server-only"`. Never import them from a
  `"use client"` file.
- Secrets live only in `lib/env.ts` (server). Only `NEXT_PUBLIC_*` values may reach
  the browser, via `lib/public-env.ts`.
- Use the Supabase **publishable** key with the user's session so RLS applies.
  Never add a service-role key to this app.

**Errors**

- Services throw `AppError(code, userFacingMessage)` for expected failures
  (not found, conflict, AI refusal). Anything else is a bug and is logged and
  returned as a generic `INTERNAL` error by `toActionError`.
- Actions return `ActionResult<T>`; components branch on `result.ok`.

**Data**

- The schema changes only through a new file in `supabase/migrations/`. Never
  edit an applied migration. Update `src/lib/supabase/database.types.ts` to match
  (regenerate with the Supabase CLI or MCP `generate_typescript_types`).
- Every table has RLS enabled with owner-only policies
  (`to authenticated using ((select auth.uid()) = user_id)`), and updates carry
  `with check` too. A row that points at another table (a project's client, a
  report's project) checks in its policy, or through a composite foreign key, that
  the target is the same user's.
- **Every new table needs Data API grants in its migration.** This project does not
  grant new tables to the API roles automatically; without
  `grant select, insert, update, delete on public.<table> to authenticated;` (and
  `revoke all … from anon;`) every query fails with `permission denied for table`,
  even though RLS is correct.
- Apply a migration to the production Supabase project before merging code that
  depends on it; `main` deploys straight to the live site.
- `reports.generated_content` is the untouched AI output; edits go to
  `final_content`. Don't overwrite `generated_content` except on regenerate.
- Repositories map snake_case rows to camelCase domain types; nothing outside
  `repository.ts` touches raw rows.

**AI**

- All Claude calls go through `src/lib/ai/`. Use structured outputs
  (`generatedReportSchema` for reports, `styleSuggestionsSchema` for learn-from-edits)
  so the response is validated, not string-parsed.
- Handle `stop_reason: "refusal"` and SDK error classes (`Anthropic.RateLimitError`,
  etc.) and map them to `AppError` codes `AI_REFUSED`, `RATE_LIMITED`, `AI_UNAVAILABLE`.
- The model comes from `ANTHROPIC_MODEL` (default `claude-opus-5-5`).
- Never put user notes in the system prompt; they go in the user message. That
  includes style notes, project titles and descriptions, and previous commitments:
  each goes in its own tagged block, escaped so it can't close the tag early.
- Agent tools (the Friday check) take no inputs: each reads only the client, project
  and week the user already picked, through the user's RLS session, so the model can't
  point a tool at other data. Cap the loop's turns and return tool failures to the
  model as `is_error` results instead of throwing.

**UI**

- Server Components by default; add `"use client"` only for interactivity.
- With `cacheComponents` on, any component that reads cookies (which is every
  data read, through Supabase) must render inside a `<Suspense>` boundary.
- Accessible by default: labeled inputs, visible focus, keyboard-operable,
  `aria-live` for async status, contrast ≥ 4.5:1.
- Every async action shows pending, success and error states.
- Colours come from tokens in `globals.css`, never hard-coded: each token has a
  light and a dark value (`light-dark()`), and palettes (`html[data-palette]`)
  override only the accent tokens. A new palette must keep text at 4.5:1 on the page,
  on surfaces and on `--accent-soft`, in both themes.
- Settings that change the look (theme, palette, text size, density, motion) are
  mirrored into the `weekwrap-display` cookie so a pre-paint script applies them
  without a flash (`features/settings/display.ts`).

**Code style**

- Prettier formats (100 cols). ESLint must pass with zero warnings.
- Named exports, no default exports except where Next.js requires them.
- Small, pure functions where possible; comments explain _why_, not _what_.

**Tests**

- Unit-test pure logic (formatters, schemas, mappers, prompt builders) and
  services with a mocked Supabase client / mocked AI generator.
- Tests live next to the code: `foo.ts` → `foo.test.ts`.
- Never call the real Claude API or a real database in tests.

## Git

- Small commits with imperative messages (`Add report formatter`).
- `npm run check` must pass before committing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
