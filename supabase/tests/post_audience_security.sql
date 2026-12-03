-- ---------- Who can see a post: repeatable security test ----------
--
-- Run AFTER migration 20261203150000_post_audience.sql, in the Supabase SQL editor (or psql). It changes NOTHING:
-- temporary accounts are made inside a transaction, and the block always ends with an error, so everything is rolled
-- back.
--
--   Success:  ERROR:  PASS post_audience_security: <n> checks
--   Failure:  ERROR:  FAIL <what went wrong>
--
-- People: the author; a friend; a Train together buddy; someone who is both; a stranger; a friend the author blocked.
-- Every post (all / friends / group) is tried by each of them through the feed, the post itself, its photo, a like, a
-- comment, a report and the profile page.

begin;
do $test$
declare
  author uuid := gen_random_uuid();
  who uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  names constant text[] := array['friend', 'buddy', 'both', 'stranger', 'blocked friend'];
  audiences constant text[] := array['all', 'friends', 'group'];
  -- expected[person][audience]
  expected constant boolean[][] := array[[true, true, false], [true, false, true], [true, true, true], [false, false, false], [false, false, false]];
  card constant jsonb := '{"title": "Legs B", "date": "2026-12-03", "totalSets": 3, "exercises": [{"name": "Squat", "sets": 3, "reps": "8"}], "prs": []}';
  grp uuid;
  posts uuid[] := array[]::uuid[];
  v_id uuid;
  v_want boolean;
  v_seen boolean;
  j jsonb;
  profile jsonb;
  visible integer;
  n integer := 0;
begin
  insert into auth.users (id, aud, role, email, created_at, updated_at)
    select id, 'authenticated', 'authenticated', 'post-aud-' || id || '@example.invalid', now(), now() from unnest(who || author) as people(id);
  insert into public.profiles (id, display_name) select id, 'Test' from unnest(who || author) as people(id) on conflict (id) do nothing;
  insert into public.friendships (user_id, friend_id)
    select author, id from unnest(array[who[1], who[3], who[5]]) as people(id) union all select id, author from unnest(array[who[1], who[3], who[5]]) as people(id);
  insert into public.buddy_groups (created_by, goal, training_days) values (author, 'general', array[1, 3, 5]) returning id into grp;
  insert into public.buddy_members (group_id, user_id, status, joined_at) select grp, id, 'active', now() from unnest(array[author, who[2], who[3]]) as people(id);
  insert into public.chat_blocks (blocker, blocked) values (author, who[5]);

  -- ---- The author posts: one per audience, the first one the way an older app does (4 arguments) ----
  perform set_config('request.jwt.claims', json_build_object('sub', author, 'role', 'authenticated')::text, true);
  set local role authenticated;
  posts := posts || public.create_post(p_date => current_date, p_card => card, p_caption => 'x', p_photo => null);
  posts := posts || public.create_post(current_date - 1, card, '', null, 'friends');
  posts := posts || public.create_post(current_date - 2, card, '', null, 'group');
  begin
    perform public.create_post(current_date - 3, card, '', null, 'public');
    raise exception 'FAIL an unknown audience was accepted';
  exception when invalid_parameter_value then n := n + 1; end;
  begin
    perform public.create_post(current_date - 3, card, '', null, null);
    raise exception 'FAIL an empty audience was accepted';
  exception when invalid_parameter_value then n := n + 1; end;
  begin
    perform 1 from public.posts limit 1;
    raise exception 'FAIL the app can read the posts table directly';
  exception when insufficient_privilege then n := n + 1; end;
  if jsonb_array_length(public.feed()) <> 3 then raise exception 'FAIL the author does not see all three posts'; end if;
  n := n + 1;
  reset role;
  if (select array_agg(p.audience order by p.session_date desc) from public.posts p where p.author_id = author) is distinct from audiences then raise exception 'FAIL audiences were not saved as chosen'; end if;
  for a in 1..3 loop update public.posts p set photo_path = author || '/' || a || '.webp' where p.id = posts[a]; end loop;
  n := n + 1;

  -- ---- Everyone else, every way in ----
  for w in 1..5 loop
    perform set_config('request.jwt.claims', json_build_object('sub', who[w], 'role', 'authenticated')::text, true);
    set local role authenticated;
    j := public.feed();
    profile := public.person_profile(author);
    visible := 0;
    for a in 1..3 loop
      v_id := posts[a];
      v_want := expected[w][a];
      if v_want then visible := visible + 1; end if;
      if (exists (select 1 from jsonb_array_elements(j) item where (item ->> 'id')::uuid = v_id)) <> v_want then raise exception 'FAIL feed: % / %', names[w], audiences[a]; end if;
      if (public.post_detail(v_id) is not null) <> v_want then raise exception 'FAIL post: % / %', names[w], audiences[a]; end if;
      if private.can_see_post_photo(author || '/' || a || '.webp') <> v_want then raise exception 'FAIL photo: % / %', names[w], audiences[a]; end if;
      if (exists (select 1 from jsonb_array_elements(coalesce(profile -> 'posts', '[]'::jsonb)) item where (item ->> 'id')::uuid = v_id)) <> v_want then raise exception 'FAIL profile list: % / %', names[w], audiences[a]; end if;
      begin perform public.set_post_like(v_id, true); v_seen := true; exception when insufficient_privilege then v_seen := false; end;
      if v_seen <> v_want then raise exception 'FAIL like: % / %', names[w], audiences[a]; end if;
      begin perform public.add_comment(v_id, 'hi'); v_seen := true; exception when insufficient_privilege then v_seen := false; end;
      if v_seen <> v_want then raise exception 'FAIL comment: % / %', names[w], audiences[a]; end if;
      begin perform public.report_post(v_id, null, 'other', ''); v_seen := true; exception when insufficient_privilege then v_seen := false; end;
      if v_seen <> v_want then raise exception 'FAIL report: % / %', names[w], audiences[a]; end if;
      n := n + 7;
    end loop;
    -- The count on the profile must not give away hidden posts.
    if coalesce((profile ->> 'post_count')::integer, 0) <> visible then raise exception 'FAIL profile count: % sees %, expected %', names[w], profile ->> 'post_count', visible; end if;
    n := n + 1;
    reset role;
  end loop;

  -- ---- Leaving the group ends access to group posts; unfriending ends access to friends posts ----
  update public.buddy_members m set status = 'left' where m.group_id = grp and m.user_id = who[2];
  delete from public.friendships f where (f.user_id = author and f.friend_id = who[1]) or (f.user_id = who[1] and f.friend_id = author);
  for w in 1..2 loop
    perform set_config('request.jwt.claims', json_build_object('sub', who[w], 'role', 'authenticated')::text, true);
    set local role authenticated;
    if jsonb_array_length(public.feed()) <> 0 then raise exception 'FAIL the former % still sees posts', names[w]; end if;
    n := n + 1;
    reset role;
  end loop;

  -- ---- Signed out: nothing ----
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  set local role anon;
  begin
    perform public.create_post(current_date, card, '', null, 'all');
    raise exception 'FAIL signed-out people can call create_post';
  exception when insufficient_privilege then n := n + 1; end;
  reset role;

  -- ---- Structure: one create_post, the helper closed to the app, the 18+ rule still on the profile page ----
  if (select count(*) from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'create_post') <> 1 then raise exception 'FAIL there is more than one create_post'; end if;
  if has_function_privilege('authenticated', 'private.can_see_post(uuid, text, uuid)', 'execute') then raise exception 'FAIL the app can call can_see_post directly'; end if;
  if position('profile.birth_date' in pg_get_functiondef('public.person_profile(uuid)'::regprocedure)) = 0 then raise exception 'FAIL the 18+ rule with the full date of birth is gone'; end if;
  n := n + 3;

  raise exception 'PASS post_audience_security: % checks', n;
end;
$test$;
rollback;
