-- Yoga Phase 3, part 3 (2026-11-30, docs/YOGA_PLAN.md): the monthly "touch your toes?" flexibility check-in.
--
--   * One answer per person per day: how far they reach in a gentle standing forward fold, on a 1–5 scale
--     (1 knees · 2 mid-shin · 3 ankles · 4 toes · 5 palms flat on the floor). Answering again the same day replaces
--     the answer. "About once a month" is decided by the app (it asks when the last answer is 28+ days old).
--   * Only the person can read, add or change their own answers (same pattern as body_weight_entries). Nothing is
--     shared with friends, buddies or trainers.
--   * Deleted with the account (cascade) and by "Delete my workout data".
--   * Why a new table: rozi_checkin_settings (20261124160000) only stores when the weekly Rozi notification is sent;
--     it keeps no answers, so it can't hold this.

create table if not exists public.flexibility_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  checked_on date not null,
  reach smallint not null check (reach between 1 and 5),
  created_at timestamptz not null default now(),
  unique (user_id, checked_on)
);
comment on table public.flexibility_checkins is 'Yoga Phase 3: monthly "touch your toes?" answers. Owner-only.';
comment on column public.flexibility_checkins.reach is '1 knees · 2 mid-shin · 3 ankles · 4 toes · 5 palms flat on the floor';

alter table public.flexibility_checkins enable row level security;
revoke all on public.flexibility_checkins from anon, authenticated;
grant select, insert, update on public.flexibility_checkins to authenticated;

drop policy if exists "Flexibility: read own" on public.flexibility_checkins;
create policy "Flexibility: read own" on public.flexibility_checkins for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Flexibility: add own" on public.flexibility_checkins;
create policy "Flexibility: add own" on public.flexibility_checkins for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Flexibility: change own" on public.flexibility_checkins;
create policy "Flexibility: change own" on public.flexibility_checkins for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- "Delete my workout data" also clears flexibility answers (the live function plus one line).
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
  delete from public.flexibility_checkins flex where flex.user_id = v_user;
end;
$function$;
