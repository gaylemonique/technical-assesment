-- Personal settings, one row per user (created on first save).
-- display_name and sign_off close every copied email and Slack message;
-- the display columns set the theme, text size, spacing and motion across the app.

create type public.app_theme as enum ('system', 'light', 'dark');
create type public.text_size as enum ('standard', 'large');
create type public.density as enum ('compact', 'comfortable');

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  sign_off text check (char_length(sign_off) <= 80),
  theme public.app_theme not null default 'system',
  text_size public.text_size not null default 'standard',
  density public.density not null default 'compact',
  reduce_motion boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

create policy "user_settings: owner can select" on public.user_settings
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_settings: owner can insert" on public.user_settings
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_settings: owner can update" on public.user_settings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
