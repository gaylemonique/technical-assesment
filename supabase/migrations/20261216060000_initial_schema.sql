-- Weekwrap initial schema.
--
-- Ownership model: every row belongs to one auth user (`user_id`). Guests are
-- Supabase anonymous users, so they get the same `authenticated` role and the
-- same row-level isolation as signed-up users.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

create type public.report_tone as enum ('formal', 'friendly', 'concise');

create type public.report_event_type as enum (
  'generated',
  'regenerated',
  'edited',
  'copied'
);

-- ---------------------------------------------------------------------------
-- Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- clients: the people a VA reports to, with their preferred style
-- ---------------------------------------------------------------------------

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  contact_name text check (char_length(contact_name) <= 80),
  tone public.report_tone not null default 'friendly',
  style_notes text check (char_length(style_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index clients_user_name_key on public.clients (user_id, lower(name));

create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- reports: one end-of-week report per client per generation
--   generated_content: the AI output, never modified (baseline for metrics)
--   final_content:     what the user edited and sent
-- ---------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  week_start date not null,
  raw_notes text not null check (char_length(raw_notes) between 1 and 20000),
  tone public.report_tone not null,
  generated_content jsonb not null,
  final_content jsonb not null,
  model text not null,
  generation_ms integer not null check (generation_ms >= 0),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  copied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reports_user_created_idx on public.reports (user_id, created_at desc);
create index reports_client_week_idx on public.reports (client_id, week_start desc);

create trigger reports_set_updated_at
before update on public.reports
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- report_events: append-only usage log, the source for "is it working?"
-- ---------------------------------------------------------------------------

create table public.report_events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  report_id uuid not null references public.reports (id) on delete cascade,
  type public.report_event_type not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index report_events_report_idx on public.report_events (report_id);
create index report_events_user_type_idx on public.report_events (user_id, type, created_at desc);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.clients enable row level security;
alter table public.reports enable row level security;
alter table public.report_events enable row level security;

-- clients
create policy "clients: owner can select" on public.clients
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "clients: owner can insert" on public.clients
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "clients: owner can update" on public.clients
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "clients: owner can delete" on public.clients
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- reports: a report may only point at one of the owner's own clients
create policy "reports: owner can select" on public.reports
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "reports: owner can insert" on public.reports
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.clients c
      where c.id = client_id and c.user_id = (select auth.uid())
    )
  );

create policy "reports: owner can update" on public.reports
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.clients c
      where c.id = client_id and c.user_id = (select auth.uid())
    )
  );

create policy "reports: owner can delete" on public.reports
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- report_events: insert and read only; the log is append-only
create policy "report_events: owner can select" on public.report_events
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "report_events: owner can insert" on public.report_events
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Data API grants (RLS above decides which rows)
-- ---------------------------------------------------------------------------

revoke all on public.clients, public.reports, public.report_events from anon;

grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant select, insert on public.report_events to authenticated;
