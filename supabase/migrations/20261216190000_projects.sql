-- Projects: titled pieces of work for a client ("Website redesign", "Q1
-- newsletter"). A report can be about one project; its commitments are then
-- checked against the previous report for the same project.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  -- What the work is, in the VA's words. Given to the AI as context.
  description text check (char_length(description) <= 1000),
  -- Archived projects drop out of the new-report picker but keep their reports.
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets reports reference (id, client_id) so a report's project is always its client's.
  constraint projects_id_client_key unique (id, client_id)
);

create unique index projects_client_title_key on public.projects (client_id, lower(title));
create index projects_user_idx on public.projects (user_id);

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy "projects: owner can select" on public.projects
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "projects: owner can insert" on public.projects
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.clients c
      where c.id = client_id and c.user_id = (select auth.uid())
    )
  );

create policy "projects: owner can update" on public.projects
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.clients c
      where c.id = client_id and c.user_id = (select auth.uid())
    )
  );

create policy "projects: owner can delete" on public.projects
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- A report is optionally about one project of its own client. Deleting the
-- project keeps the report and clears only project_id.
alter table public.reports
  add column project_id uuid,
  add constraint reports_project_fkey
    foreign key (project_id, client_id) references public.projects (id, client_id)
    on delete set null (project_id);

create index reports_project_date_idx on public.reports (project_id, report_date desc);

-- Data API grants (RLS above decides which rows).
revoke all on public.projects from anon;
grant select, insert, update, delete on public.projects to authenticated;
