-- Report a Rozi answer (2026-12-22, for Google Play's rule on AI-generated content).
--
--   * rozi_answer_reports: the reported answer, the question before it, a reason and an optional note.
--   * Closed table (row-level security on, no policies, no grants): people only add, through the function below.
--     The owner reads reports in the Supabase dashboard.
--   * The same answer is stored once per person; at most 20 reports a day each.
--   * Deleted with the account (cascade).

create table if not exists public.rozi_answer_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('unsafe', 'inappropriate', 'wrong', 'other')),
  note text not null default '' check (char_length(note) <= 500),
  question text not null default '' check (char_length(question) <= 1000),
  answer text not null check (char_length(answer) between 1 and 4000),
  created_at timestamptz not null default now()
);
create unique index if not exists rozi_answer_reports_once_idx on public.rozi_answer_reports (user_id, md5(answer));
create index if not exists rozi_answer_reports_user_time_idx on public.rozi_answer_reports (user_id, created_at desc);
comment on table public.rozi_answer_reports is 'Rozi answers people reported, with a copy of the text. Reviewed by the owner.';

alter table public.rozi_answer_reports enable row level security;
revoke all on public.rozi_answer_reports from public, anon, authenticated;

create or replace function public.rozi_report_answer(p_question text, p_answer text, p_reason text, p_note text default '')
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_answer text := left(btrim(coalesce(p_answer, '')), 4000);
begin
  if v_user is null then raise exception 'Sign in to report.' using errcode = '42501'; end if;
  if v_answer = '' then raise exception 'There is no answer to report.' using errcode = '22023'; end if;
  if p_reason is null or p_reason not in ('unsafe', 'inappropriate', 'wrong', 'other') then raise exception 'Choose a reason.' using errcode = '22023'; end if;
  -- One at a time per person, so the daily limit can't be raced.
  perform pg_advisory_xact_lock(hashtextextended('rozi_report:' || v_user::text, 0));
  if (select count(*) from public.rozi_answer_reports where user_id = v_user and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That''s a lot of reports for one day. Try again tomorrow.' using errcode = '54000';
  end if;
  insert into public.rozi_answer_reports (user_id, reason, note, question, answer)
  values (v_user, p_reason, left(btrim(coalesce(p_note, '')), 500), left(btrim(coalesce(p_question, '')), 1000), v_answer)
  on conflict do nothing;
  return true;
end;
$$;

revoke all on function public.rozi_report_answer(text, text, text, text) from public, anon;
grant execute on function public.rozi_report_answer(text, text, text, text) to authenticated;
