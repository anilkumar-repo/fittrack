-- The old people search is closed (2026-12-28, the owner: "Yes, remove it all").
--
-- "Find friends" left the app on 2026-12-22, but any signed-in account could still call its search, and every new adult
-- account started findable without being asked.
--   * Nobody is findable, and nobody can become findable: off for everyone, off for new accounts, forced off on save.
--   * The search, the suggestions and the @username functions can't be called from the app any more.
--   * Unchanged: friend codes and links, friend requests between people with a friend in common, answering a request,
--     friends' profiles. Usernames and bios already saved stay in the table; the app no longer shows them.

alter table public.profiles alter column findable set default false;
comment on column public.profiles.findable is 'Not used any more: always false since 2026-12-28 (forced by a trigger).';

create or replace function private.enforce_findable()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.findable := false;
  if new.username is not null then new.username := lower(btrim(new.username)); end if;
  return new;
end;
$$;

update public.profiles set findable = false where findable;

revoke all on function public.search_people(text), public.suggested_people(), public.username_available(text), public.set_public_profile(text, text, boolean)
  from public, anon, authenticated;
