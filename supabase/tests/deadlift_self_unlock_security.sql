-- ---------- Deadlifts without a trainer: repeatable security test ----------
--
-- Run AFTER migration 20261224120000_deadlift_self_unlock.sql, in the Supabase SQL editor (or psql). It changes NOTHING:
-- temporary accounts are made inside a transaction, and the block always ends with an error, so everything is rolled back.
--
--   Success:  ERROR:  PASS deadlift_self_unlock_security: 9 checks
--   Failure:  ERROR:  FAIL <what went wrong>

begin;
do $test$
declare
  person uuid := gen_random_uuid();
  coach uuid := gen_random_uuid();
  hinge constant jsonb := '{"exercises": [{"id": "dumbbell_rdl", "name": "Dumbbell Romanian deadlift"}]}';
  squat constant jsonb := '{"exercises": [{"id": "goblet_squat", "name": "Goblet squat"}]}';
  n integer := 0;
  touched integer;
begin
  insert into auth.users (id, aud, role, email, created_at, updated_at)
    select id, 'authenticated', 'authenticated', 'deadlift-' || id || '@example.invalid', now(), now() from unnest(array[person, coach]) as people(id);
  insert into public.profiles (id, display_name) select id, 'Test' from unnest(array[person, coach]) as people(id) on conflict (id) do nothing;

  perform set_config('request.jwt.claims', json_build_object('sub', person, 'role', 'authenticated')::text, true);
  set local role authenticated;

  -- 1. Locked by default; 2. other workouts still save.
  begin
    insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-01', 'planned', 't', '1', '1', hinge);
    raise exception 'FAIL a deadlift was saved while locked';
  exception when insufficient_privilege then n := n + 1; end;
  insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-01', 'planned', 't', '1', '1', squat);
  n := n + 1;

  -- 3. Nobody can confirm for someone else.
  update public.profiles set deadlift_confirmed_on = current_date where id = coach;
  get diagnostics touched = row_count;
  if touched <> 0 then raise exception 'FAIL changed another person''s confirmation'; end if;
  n := n + 1;

  -- 4. Your own confirmation opens them.
  update public.profiles set deadlift_confirmed_on = current_date where id = person;
  insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-02', 'in_progress', 't', '1', '1', hinge);
  n := n + 1;

  -- 5. With an active trainer who hasn't approved, they are locked; 6. a day already trained can still be corrected.
  reset role;
  insert into public.trainer_clients (trainer_id, client_id, status, created_by) values (coach, person, 'active', coach);
  set local role authenticated;
  begin
    insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-03', 'planned', 't', '1', '1', hinge);
    raise exception 'FAIL a deadlift was saved against the trainer';
  exception when insufficient_privilege then n := n + 1; end;
  insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-02', 'in_progress', 't', '1', '2', hinge)
    on conflict (user_id, workout_date) do update set rule_version = excluded.rule_version;
  n := n + 1;

  -- 7. Without the trainer it opens again; 8. locking it yourself closes it; 9. the plan must still hold an exercise list.
  reset role;
  update public.trainer_clients set status = 'inactive' where trainer_id = coach and client_id = person;
  set local role authenticated;
  insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-03', 'planned', 't', '1', '1', hinge);
  n := n + 1;
  update public.profiles set deadlift_confirmed_on = null where id = person;
  begin
    insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-04', 'planned', 't', '1', '1', hinge);
    raise exception 'FAIL a deadlift was saved after locking again';
  exception when insufficient_privilege then n := n + 1; end;
  begin
    insert into public.workout_sessions (user_id, workout_date, status, template_key, template_version, rule_version, plan_snapshot) values (person, '2026-12-05', 'planned', 't', '1', '1', '{}');
    raise exception 'FAIL a plan without exercises was saved';
  exception when check_violation then n := n + 1; end;

  reset role;
  raise exception 'PASS deadlift_self_unlock_security: % checks', n;
end;
$test$;
rollback;
