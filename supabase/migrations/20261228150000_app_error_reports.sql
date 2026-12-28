-- Error reports from phones (2026-12-28, owner's choice 16A).
--
--   * app_error_reports: when the app breaks, which page, what kind of error, where in RozFit's code, app version, and
--     phone and browser type. No person, email, internet address, message text or web address is stored.
--   * The same error on the same day is one row with a count.
--   * Closed table (row-level security on, no policies, no grants). Only the server adds, through the function below.
--     The owner reads it in the Supabase dashboard.
--   * At most 300 different errors a day, because the page that receives reports is open to everyone.
--   * Rows are deleted after 30 days, every night.

create table if not exists public.app_error_reports (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'utc')::date,
  page text not null check (char_length(page) <= 40),
  error text not null check (char_length(error) <= 40),
  react_code integer not null default 0 check (react_code between 0 and 9999),
  code text not null default '' check (char_length(code) <= 400),
  version text not null check (char_length(version) <= 12),
  system text not null check (char_length(system) <= 24),
  browser text not null check (char_length(browser) <= 24),
  times integer not null default 1,
  last_seen timestamptz not null default now(),
  unique (day, page, error, react_code, code, version, system, browser)
);
comment on table public.app_error_reports is 'When the app broke on a phone. No personal data. Deleted after 30 days.';

alter table public.app_error_reports enable row level security;
revoke all on public.app_error_reports from public, anon, authenticated;

create or replace function public.app_log_error(p_page text, p_error text, p_react integer, p_code text, p_version text, p_system text, p_browser text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_day date := (now() at time zone 'utc')::date;
begin
  -- One at a time, so the daily limit can't be raced.
  perform pg_advisory_xact_lock(hashtextextended('app_log_error', 0));
  update public.app_error_reports r set times = least(r.times, 999999) + 1, last_seen = now()
    where r.day = v_day and r.page = p_page and r.error = p_error and r.react_code = p_react and r.code = p_code
      and r.version = p_version and r.system = p_system and r.browser = p_browser;
  if found then return; end if;
  if (select count(*) from public.app_error_reports r where r.day = v_day) >= 300 then return; end if;
  insert into public.app_error_reports (day, page, error, react_code, code, version, system, browser)
  values (v_day, p_page, p_error, p_react, p_code, p_version, p_system, p_browser);
end;
$$;
revoke all on function public.app_log_error(text, text, integer, text, text, text, text) from public, anon, authenticated;
grant execute on function public.app_log_error(text, text, integer, text, text, text, text) to service_role;

-- Every night at 03:20 UTC. pg_cron is already used for reminders.
select cron.schedule('rozfit-clean-error-reports', '20 3 * * *', $$delete from public.app_error_reports where day < (now() at time zone 'utc')::date - 30$$);
