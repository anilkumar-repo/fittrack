-- Yoga Phase 1 (2026-11-26, docs/YOGA_PLAN.md): finished yoga flows, so they count toward the streak and sync across
-- devices. One row per finished flow. Only the person can read, add or remove their own rows; nothing is shared.
-- Deleted with the account (cascade) and by "Delete my workout data".

create table if not exists public.yoga_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  done_on date not null,
  flow_id text not null check (flow_id ~ '^[a-z0-9-]{1,64}$'),
  minutes smallint not null check (minutes between 1 and 180),
  created_at timestamptz not null default now()
);
create index if not exists yoga_sessions_user_day_idx on public.yoga_sessions (user_id, done_on);
alter table public.yoga_sessions enable row level security;
revoke all on public.yoga_sessions from anon, authenticated;
grant select, insert, delete on public.yoga_sessions to authenticated;
create policy "Yoga: read own" on public.yoga_sessions for select to authenticated using ((select auth.uid()) = user_id);
create policy "Yoga: add own" on public.yoga_sessions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Yoga: remove own" on public.yoga_sessions for delete to authenticated using ((select auth.uid()) = user_id);

-- "Delete my workout data" also clears finished yoga flows (same function, one more line).
create or replace function public.delete_my_workout_data()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Sign in to delete your workout data.' using errcode = '42501';
  end if;
  delete from public.workout_sessions sessions where sessions.user_id = v_user;
  delete from public.body_weight_entries entries where entries.user_id = v_user;
  delete from public.yoga_sessions yoga where yoga.user_id = v_user;
end;
$function$;
