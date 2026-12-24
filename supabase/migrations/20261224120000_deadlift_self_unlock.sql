-- Deadlifts without a trainer (2026-12-24, owner's request).
--
--   * profiles.deadlift_confirmed_on: the day the person confirmed they already deadlift safely (null = not confirmed).
--     Only the person can write it (the existing profile policies). The app offers it at Advanced and Pro, 18 or over.
--   * The workout guard now lets a deadlift plan be saved when
--       1. a trainer approved it (as before), or
--       2. the person confirmed it AND has no active trainer (with a trainer, the trainer decides), or
--       3. that day was already trained with a deadlift plan, so an old log can still be corrected later.
--   * Nothing else changes: no new grants or policies. The function still runs as the signed-in person, so it only
--     sees their own rows.

alter table public.profiles add column if not exists deadlift_confirmed_on date;
comment on column public.profiles.deadlift_confirmed_on is 'Day the person confirmed deadlift experience themselves. Ignored while they have an active trainer.';

create or replace function private.plan_has_deadlift(p_plan jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select exists (
    select 1
    from jsonb_array_elements(case when jsonb_typeof(p_plan -> 'exercises') = 'array' then p_plan -> 'exercises' else '[]'::jsonb end) as plan_items(exercise)
    where lower(coalesce(plan_items.exercise ->> 'id', '') || ' ' || coalesce(plan_items.exercise ->> 'name', ''))
      ~ '(^|[^a-z])(deadlift|rdl|stiff[ -]?leg)([^a-z]|$)'
  );
$$;
revoke all on function private.plan_has_deadlift(jsonb) from public, anon;
-- The guard runs as the signed-in person, so they need to be able to call this helper.
grant execute on function private.plan_has_deadlift(jsonb) to authenticated, service_role;

create or replace function private.guard_workout_deadlift_restriction()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if jsonb_typeof(new.plan_snapshot) is distinct from 'object' or jsonb_typeof(new.plan_snapshot -> 'exercises') is distinct from 'array' then
    raise exception 'Workout plans must contain an exercise list.' using errcode = '23514';
  end if;
  if private.plan_has_deadlift(new.plan_snapshot)
    and not exists (
      select 1 from public.trainer_rules rules
      where rules.user_id = new.user_id and rules.deadlift_enabled is true
    )
    and not (
      exists (select 1 from public.profiles own where own.id = new.user_id and own.deadlift_confirmed_on is not null)
      and not exists (select 1 from public.trainer_clients links where links.client_id = new.user_id and links.status = 'active')
    )
    and not exists (
      select 1 from public.workout_sessions saved
      where saved.user_id = new.user_id and saved.workout_date = new.workout_date
        and saved.status in ('completed', 'in_progress') and private.plan_has_deadlift(saved.plan_snapshot)
    )
  then raise exception 'Deadlifts are locked for this account. Unlock them in Settings, Safety rules, or ask your trainer.' using errcode = '42501'; end if;
  return new;
end;
$function$;
