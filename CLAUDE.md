# CLAUDE.md

All project instructions live in [AGENTS.md](AGENTS.md) so every coding agent reads the same rules.

@AGENTS.md

## Claude Code specifics

- Before finishing any task, run `npm run check` and fix what it reports.
- For library APIs (Next.js 16, Supabase, Anthropic SDK), check current docs rather than relying on memory: these versions are newer than most training data.
- Database work: write a new migration in `supabase/migrations/`; don't change schema through the dashboard.
