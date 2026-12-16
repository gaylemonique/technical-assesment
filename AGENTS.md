# AGENTS.md

Instructions for AI coding agents (and humans) working in this repo. Read this
before changing code. `README.md` covers the product; this file covers how the
code is organized and the rules for changing it.

## What this is

**Weekwrap** turns a remote assistant's messy weekly notes into a client-ready
end-of-week report. Paste notes → Claude returns a structured report → edit
inline → copy as email or Slack text. Usage events feed an Insights page that
answers "is this actually saving time?".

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
Supabase project with the migration in `supabase/migrations/` applied and
**Anonymous sign-ins enabled** (Dashboard → Authentication → Sign In / Providers).

## Project structure

```
src/
  app/                    Routes only: pages, layouts, loading/error states.
                          Thin: fetch via feature queries, render feature components.
  features/<feature>/     Everything for one domain area (reports, clients):
    schemas.ts            Zod schemas + domain types. The contract for the feature.
    actions.ts            "use server" actions: the UI's only write path.
    service.ts            Use cases / business rules (server-only).
    queries.ts            Read functions for Server Components (server-only).
    repository.ts         Supabase row access and row↔domain mapping (server-only).
    format.ts             Pure helpers (no I/O).
    components/           UI specific to this feature.
  components/ui/          Generic, reusable UI primitives (Button, Textarea, ...).
  lib/
    ai/                   Claude client + report generation prompt.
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
  `with check` too.
- `reports.generated_content` is the untouched AI output; edits go to
  `final_content`. Don't overwrite `generated_content` except on regenerate.
- Repositories map snake_case rows to camelCase domain types; nothing outside
  `repository.ts` touches raw rows.

**AI**

- All Claude calls go through `src/lib/ai/`. Use structured outputs with
  `reportContentSchema` so the response is validated, not string-parsed.
- Handle `stop_reason: "refusal"` and SDK error classes (`Anthropic.RateLimitError`,
  etc.) and map them to `AppError` codes `AI_REFUSED`, `RATE_LIMITED`, `AI_UNAVAILABLE`.
- The model comes from `ANTHROPIC_MODEL` (default `claude-opus-5-5`).
- Never put user notes in the system prompt; they go in the user message.

**UI**

- Server Components by default; add `"use client"` only for interactivity.
- With `cacheComponents` on, any component that reads cookies (which is every
  data read, through Supabase) must render inside a `<Suspense>` boundary.
- Accessible by default: labeled inputs, visible focus, keyboard-operable,
  `aria-live` for async status, contrast ≥ 4.5:1.
- Every async action shows pending, success and error states.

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
