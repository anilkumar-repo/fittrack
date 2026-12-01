-- Yoga Phase 3, part 2 (2026-11-30, docs/YOGA_PLAN.md): yoga in the feed, and Train together buddies see each
-- other's yoga.
--
--   Feed posts
--     * posts.kind: 'workout' (every existing post) or 'yoga'. One post per person per day PER KIND, so someone can
--       post a workout and a yoga flow on the same day. Who can see a post is unchanged (can_see_posts).
--     * create_yoga_post(): the card is built here, from the person's own finished flow in yoga_sessions (date + flow).
--       Nobody can post a flow they didn't finish, or make up the minutes. Caption, photo, rate limit and date window
--       follow create_post.
--     * The yoga card keeps an empty "exercises" list, so an older copy of the app shows it without breaking.
--     * my_post_dates() now lists workout posts only (unchanged meaning); my_yoga_post_dates() lists yoga posts.
--     * Likes, comments, reports, delete and feed reading are unchanged and work for both kinds.
--
--   Train together
--     * buddy_yoga(): finished flows (date, flow, minutes) of the active members of YOUR group, last 90 days at most.
--       Same audience as buddy_overview(), which already shows buddies' workout days. Nothing for anyone else.
--     * "The same flow that day" is worked out in the app from the group and the date; no table needed.

-- ---------- Posts: kind ----------

alter table public.posts add column if not exists kind text not null default 'workout';
alter table public.posts drop constraint if exists posts_kind_valid;
alter table public.posts add constraint posts_kind_valid check (kind in ('workout', 'yoga'));
comment on column public.posts.kind is 'Yoga Phase 3: workout | yoga. One post per person per day per kind.';

create unique index if not exists posts_one_per_day_kind_idx on public.posts (author_id, session_date, kind) where deleted_at is null;
drop index if exists public.posts_one_per_day_idx;

-- create_post: unchanged except the "already posted" check looks at workout posts only.
create or replace function public.create_post(p_date date, p_card jsonb, p_caption text default '', p_photo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_caption text := btrim(coalesce(p_caption, ''));
  v_photo text := nullif(btrim(coalesce(p_photo, '')), '');
  v_id uuid;
begin
  if v_user is null then raise exception 'Sign in to post.' using errcode = '42501'; end if;
  if p_date is null or p_date > current_date + 1 or p_date < current_date - 7 then raise exception 'You can post workouts from the last week.' using errcode = '22023'; end if;
  if not private.valid_workout_card(p_card) then raise exception 'That workout can''t be posted.' using errcode = '22023'; end if;
  if char_length(v_caption) > 1000 then raise exception 'Keep the caption under 1,000 characters.' using errcode = '22023'; end if;
  if v_photo is not null and (split_part(v_photo, '/', 1) <> v_user::text or not exists (
    select 1 from storage.objects objects where objects.bucket_id = 'post-photos' and objects.name = v_photo)) then
    raise exception 'That photo wasn''t uploaded. Please try again.' using errcode = '22023';
  end if;
  if (select count(*) from public.posts posts where posts.author_id = v_user and posts.created_at > now() - interval '1 day') >= 10 then
    raise exception 'That''s a lot of posts today — try again tomorrow.' using errcode = '22023';
  end if;
  if exists (select 1 from public.posts posts where posts.author_id = v_user and posts.session_date = p_date and posts.kind = 'workout' and posts.deleted_at is null) then
    raise exception 'You already posted this workout.' using errcode = '22023';
  end if;
  insert into public.posts (author_id, session_date, card, caption, photo_path, kind) values (v_user, p_date, p_card, v_caption, v_photo, 'workout') returning id into v_id;
  return v_id;
end;
$$;

-- Post a finished yoga flow. The title is the app's flow name (shown on the card); minutes come from yoga_sessions.
create or replace function public.create_yoga_post(p_date date, p_flow_id text, p_title text, p_caption text default '', p_photo text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_title text := btrim(coalesce(p_title, ''));
  v_caption text := btrim(coalesce(p_caption, ''));
  v_photo text := nullif(btrim(coalesce(p_photo, '')), '');
  v_minutes integer;
  v_id uuid;
begin
  if v_user is null then raise exception 'Sign in to post.' using errcode = '42501'; end if;
  if p_date is null or p_date > current_date + 1 or p_date < current_date - 7 then raise exception 'You can post yoga from the last week.' using errcode = '22023'; end if;
  if coalesce(p_flow_id, '') !~ '^[a-z0-9-]{1,64}$' then raise exception 'That flow can''t be posted.' using errcode = '22023'; end if;
  if char_length(v_title) not between 1 and 80 then raise exception 'That flow can''t be posted.' using errcode = '22023'; end if;
  if char_length(v_caption) > 1000 then raise exception 'Keep the caption under 1,000 characters.' using errcode = '22023'; end if;
  select sum(yoga.minutes) into v_minutes from public.yoga_sessions yoga
    where yoga.user_id = v_user and yoga.done_on = p_date and yoga.flow_id = p_flow_id;
  if v_minutes is null then raise exception 'Finish the flow first, then you can post it.' using errcode = '22023'; end if;
  if v_photo is not null and (split_part(v_photo, '/', 1) <> v_user::text or not exists (
    select 1 from storage.objects objects where objects.bucket_id = 'post-photos' and objects.name = v_photo)) then
    raise exception 'That photo wasn''t uploaded. Please try again.' using errcode = '22023';
  end if;
  if (select count(*) from public.posts posts where posts.author_id = v_user and posts.created_at > now() - interval '1 day') >= 10 then
    raise exception 'That''s a lot of posts today — try again tomorrow.' using errcode = '22023';
  end if;
  if exists (select 1 from public.posts posts where posts.author_id = v_user and posts.session_date = p_date and posts.kind = 'yoga' and posts.deleted_at is null) then
    raise exception 'You already posted yoga for this day.' using errcode = '22023';
  end if;
  insert into public.posts (author_id, session_date, card, caption, photo_path, kind)
  values (v_user, p_date,
    jsonb_build_object('kind', 'yoga', 'title', v_title, 'flow_id', p_flow_id, 'minutes', least(v_minutes, 180), 'exercises', '[]'::jsonb),
    v_caption, v_photo, 'yoga')
  returning id into v_id;
  return v_id;
end;
$$;

-- Workout days you've already posted (meaning unchanged: workout posts only).
create or replace function public.my_post_dates(p_since date)
returns setof date language sql stable security definer set search_path = '' as $$
  select posts.session_date from public.posts posts
  where posts.author_id = (select auth.uid()) and posts.kind = 'workout' and posts.deleted_at is null and posts.session_date >= coalesce(p_since, current_date - 30);
$$;

-- Yoga days you've already posted.
create or replace function public.my_yoga_post_dates(p_since date)
returns setof date language sql stable security definer set search_path = '' as $$
  select posts.session_date from public.posts posts
  where posts.author_id = (select auth.uid()) and posts.kind = 'yoga' and posts.deleted_at is null and posts.session_date >= coalesce(p_since, current_date - 30);
$$;

-- ---------- Train together: buddies' yoga ----------

create or replace function public.buddy_yoga(p_since date default current_date - 14)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_group uuid := private.my_buddy_group();
  v_since date := greatest(coalesce(p_since, current_date - 14), current_date - 90);
begin
  if (select auth.uid()) is null or v_group is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('user_id', yoga.user_id, 'date', yoga.done_on, 'flow_id', yoga.flow_id, 'minutes', yoga.minutes) order by yoga.done_on, yoga.created_at)
    from public.yoga_sessions yoga
    join public.buddy_members members on members.user_id = yoga.user_id and members.group_id = v_group and members.status = 'active'
    where yoga.done_on >= v_since
  ), '[]'::jsonb);
end;
$$;

-- ---------- Access ----------

revoke all on function public.create_yoga_post(date, text, text, text, text), public.my_yoga_post_dates(date), public.buddy_yoga(date) from public, anon;
grant execute on function public.create_yoga_post(date, text, text, text, text), public.my_yoga_post_dates(date), public.buddy_yoga(date) to authenticated;
-- create_post and my_post_dates keep their existing grants (create or replace keeps them).
