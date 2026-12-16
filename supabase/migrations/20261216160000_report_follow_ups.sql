-- Last week's commitments, checked against this week's notes when a report is
-- drafted. Private to the VA: kept out of final_content, so it is never part of
-- what the client receives.

alter table public.reports
  add column follow_ups jsonb not null default '[]'::jsonb
    constraint reports_follow_ups_is_array check (jsonb_typeof(follow_ups) = 'array');
