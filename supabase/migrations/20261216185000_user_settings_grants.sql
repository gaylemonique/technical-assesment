-- 20261216180000_user_settings created the table without Data API grants, so
-- every read failed with "permission denied". RLS still decides which rows.
revoke all on public.user_settings from anon;
grant select, insert, update on public.user_settings to authenticated;
