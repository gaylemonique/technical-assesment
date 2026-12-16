-- Daily (end-of-day) reports alongside weekly ones.
--
-- week_start stays the Monday of the week for both kinds, so a week's dailies
-- can be found together. report_date is the day a daily report covers; for a
-- weekly report it equals week_start.

create type public.report_kind as enum ('weekly', 'daily');

-- The kind of report a client usually gets; the new-report form starts with it.
alter table public.clients
  add column report_kind public.report_kind not null default 'weekly';

alter table public.reports
  add column kind public.report_kind not null default 'weekly',
  add column report_date date;

update public.reports set report_date = week_start where report_date is null;

alter table public.reports
  alter column report_date set not null,
  add constraint reports_period_check check (
    case kind
      when 'weekly' then report_date = week_start
      else week_start = report_date - (extract(isodow from report_date)::int - 1)
    end
  );

-- "What did this client hear last?" looks up the latest earlier report by date.
create index reports_client_date_idx on public.reports (client_id, report_date desc);
