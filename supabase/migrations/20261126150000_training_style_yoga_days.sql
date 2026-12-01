-- Yoga Phase 2 (2026-11-26, docs/YOGA_PLAN.md): what the person came for, and their yoga days.
--
--   training_style  'strength' | 'yoga' | 'both'. Onboarding asks "What brings you here?". Default 'strength', so every
--                   existing person keeps exactly the app they have now. 'yoga' skips the gym questions and puts
--                   today's flow first; 'both' adds yoga on chosen days.
--   yoga_days       Weekdays (0 = Sunday … 6 = Saturday, the same numbering as training_days) for a yoga flow.
--
-- Both live on the person's own profile row and are read and written only through the existing profile RLS (a person
-- can read and update only their own row), so no new policy, function or grant is needed.

alter table public.profiles
  add column if not exists training_style text not null default 'strength',
  add column if not exists yoga_days smallint[] not null default '{}';

alter table public.profiles drop constraint if exists profiles_training_style_valid;
alter table public.profiles
  add constraint profiles_training_style_valid check (training_style in ('strength', 'yoga', 'both'));

alter table public.profiles drop constraint if exists profiles_yoga_days_valid;
alter table public.profiles
  add constraint profiles_yoga_days_valid check (yoga_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[] and cardinality(yoga_days) <= 7);

comment on column public.profiles.training_style is 'Yoga Phase 2: strength | yoga | both (onboarding "What brings you here?"). Owner-only via profiles RLS.';
comment on column public.profiles.yoga_days is 'Yoga Phase 2: weekdays (0 = Sunday … 6) for a yoga flow. Owner-only via profiles RLS.';
