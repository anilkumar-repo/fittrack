-- Who can see a workout post (2026-12-03): the author chooses before publishing.
--   * posts.audience: 'all' (friends and the Train together group, as until now), 'friends' or 'group'. Every existing
--     post keeps 'all'. Yoga posts keep 'all' too (create_yoga_post is unchanged).
--   * It only ever NARROWS who sees a post. Strangers never see any, and a block hides everything both ways, as before.
--   * Someone who is both a friend and in the group sees 'friends' and 'group' posts.
--   * Friendship and group are checked when a post is read: leaving the group ends access to its posts.
--   * Every way to reach a post uses the new check: feed, one post, photo, like, comment, report, profile page.
--   Needs: 20261130120000_yoga_posts_buddy_yoga.sql. Repeatable test: supabase/tests/post_audience_security.sql.

alter table public.posts add column if not exists audience text not null default 'all';
alter table public.posts drop constraint if exists posts_audience_valid;
alter table public.posts add constraint posts_audience_valid check (audience in ('all', 'friends', 'group'));
comment on column public.posts.audience is 'Who may see it, besides the author: all (friends and Train together group) | friends | group. Never strangers.';

-- May this viewer see THIS post? can_see_posts (the author at all, and no block) stays the outer limit.
create or replace function private.can_see_post(p_author uuid, p_audience text, p_viewer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.can_see_posts(p_author, p_viewer) and (
    p_author = p_viewer
    or p_audience = 'all'
    or (p_audience = 'friends' and private.are_friends(p_viewer, p_author))
    or (p_audience = 'group' and private.same_buddy_group(p_viewer, p_author))
  ), false);
$$;
revoke all on function private.can_see_post(uuid, text, uuid) from public, anon, authenticated;

-- ---------- Reading ----------

create or replace function private.can_see_post_photo(p_name text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.posts posts
    where posts.photo_path = p_name and posts.deleted_at is null and private.can_see_post(posts.author_id, posts.audience, (select auth.uid()))
  );
$$;

create or replace function public.feed(p_before timestamptz default null, p_limit integer default 20)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(private.post_json(full_post, v_user, 2) order by full_post.created_at desc)
    from (
      select posts.id from public.posts posts
      where posts.deleted_at is null and (p_before is null or posts.created_at < p_before) and private.can_see_post(posts.author_id, posts.audience, v_user)
      order by posts.created_at desc
      limit least(greatest(coalesce(p_limit, 20), 1), 50)
    ) listed
    join public.posts full_post on full_post.id = listed.id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.post_detail(p_post uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_post public.posts%rowtype;
begin
  select * into v_post from public.posts posts where posts.id = p_post and posts.deleted_at is null;
  if not found or not private.can_see_post(v_post.author_id, v_post.audience, v_user) then return null; end if;
  return private.post_json(v_post, v_user, 200);
end;
$$;

-- The profile page is changed in place, so the live 18+ rule (full date of birth, 20261119090000) stays as it is. Its
-- list and its count now cover only posts this viewer may see.
do $patch$
declare
  v_def text := pg_get_functiondef('public.person_profile(uuid)'::regprocedure);
  v_list constant text := 'private.can_see_posts(posts.author_id, v_user)';
  v_count constant text := 'from public.posts posts where posts.author_id = p_user and posts.deleted_at is null)';
  v_new constant text := 'private.can_see_post(posts.author_id, posts.audience, v_user)';
begin
  if position(v_new in v_def) > 0 then return; end if;
  if position(v_list in v_def) = 0 or position(v_count in v_def) = 0 then raise exception 'person_profile is not the version this migration knows. Nothing was changed.'; end if;
  v_def := replace(v_def, v_list, v_new);
  v_def := replace(v_def, v_count, left(v_count, -1) || ' and ' || v_new || ')');
  execute v_def;
end;
$patch$;

-- ---------- Liking, commenting, reporting ----------

create or replace function public.set_post_like(p_post uuid, p_on boolean)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_visible boolean := (select private.can_see_post(posts.author_id, posts.audience, (select auth.uid())) from public.posts posts where posts.id = p_post and posts.deleted_at is null);
begin
  if v_user is null or not coalesce(v_visible, false) then raise exception 'You can''t see this post.' using errcode = '42501'; end if;
  if p_on then insert into public.post_likes (post_id, user_id) values (p_post, v_user) on conflict do nothing;
  else delete from public.post_likes likes where likes.post_id = p_post and likes.user_id = v_user; end if;
  return (select count(*) from public.post_likes likes where likes.post_id = p_post);
end;
$$;

create or replace function public.add_comment(p_post uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_visible boolean := (select private.can_see_post(posts.author_id, posts.audience, (select auth.uid())) from public.posts posts where posts.id = p_post and posts.deleted_at is null);
  v_body text := btrim(coalesce(p_body, ''));
  v_row public.post_comments%rowtype;
begin
  if v_user is null or not coalesce(v_visible, false) then raise exception 'You can''t see this post.' using errcode = '42501'; end if;
  if v_body = '' then raise exception 'Write a comment first.' using errcode = '22023'; end if;
  if char_length(v_body) > 500 then raise exception 'Keep comments under 500 characters.' using errcode = '22023'; end if;
  if (select count(*) from public.post_comments comments where comments.author_id = v_user and comments.created_at > now() - interval '1 minute') >= 10 then
    raise exception 'Slow down a little — try again in a minute.' using errcode = '22023';
  end if;
  insert into public.post_comments (post_id, author_id, body) values (p_post, v_user, v_body) returning * into v_row;
  return jsonb_build_object('id', v_row.id, 'post_id', v_row.post_id, 'author_id', v_row.author_id, 'body', v_row.body, 'created_at', v_row.created_at);
end;
$$;

create or replace function public.report_post(p_post uuid, p_comment uuid, p_reason text, p_note text default '')
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_post public.posts%rowtype;
  v_comment public.post_comments%rowtype;
begin
  if v_user is null then raise exception 'Sign in to report.' using errcode = '42501'; end if;
  select * into v_post from public.posts posts where posts.id = p_post;
  if not found or not private.can_see_post(v_post.author_id, v_post.audience, v_user) then raise exception 'You can only report what you can see.' using errcode = '42501'; end if;
  if p_reason not in ('harassment', 'inappropriate', 'spam', 'unsafe', 'other') then raise exception 'Choose a reason.' using errcode = '22023'; end if;
  if p_comment is not null then
    select * into v_comment from public.post_comments comments where comments.id = p_comment and comments.post_id = p_post;
    if not found then raise exception 'That comment isn''t on this post.' using errcode = '22023'; end if;
    if v_comment.author_id = v_user then raise exception 'That''s your own comment.' using errcode = '22023'; end if;
  elsif v_post.author_id = v_user then
    raise exception 'That''s your own post.' using errcode = '22023';
  end if;
  insert into public.post_reports (reporter, post_id, comment_id, reported_user, reason, note, snapshot)
  values (v_user, p_post, p_comment, coalesce(v_comment.author_id, v_post.author_id), p_reason, left(btrim(coalesce(p_note, '')), 500),
    case when p_comment is not null then v_comment.body else coalesce(v_post.card ->> 'title', '') || ' — ' || v_post.caption || coalesce(' [photo ' || v_post.photo_path || ']', '') end)
  on conflict do nothing;
  return true;
end;
$$;

-- ---------- Posting ----------

-- The old 4-argument version goes away: two versions with defaults would be ambiguous. Older copies of the app send
-- the same 4 named arguments and get 'all'.
drop function if exists public.create_post(date, jsonb, text, text);
create or replace function public.create_post(p_date date, p_card jsonb, p_caption text default '', p_photo text default null, p_audience text default 'all')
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
  if p_audience is null or p_audience not in ('all', 'friends', 'group') then raise exception 'Choose who can see it.' using errcode = '22023'; end if;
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
  insert into public.posts (author_id, session_date, card, caption, photo_path, kind, audience) values (v_user, p_date, p_card, v_caption, v_photo, 'workout', p_audience) returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.create_post(date, jsonb, text, text, text) from public, anon;
grant execute on function public.create_post(date, jsonb, text, text, text) to authenticated, service_role;
-- The other functions keep their existing grants (create or replace keeps them).
