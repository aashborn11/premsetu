-- Round 3: who manages a profile, and partner preferences.

-- Many profiles in India are made by a parent or sibling. Shown on the profile.
create type public.managed_by as enum ('self', 'parent', 'sibling', 'relative', 'friend');
alter table public.profiles add column managed_by public.managed_by not null default 'self';

-- What someone is looking for. Kept apart from the profile so changing it
-- does not send a live profile back to review, and private to its owner.
create table public.partner_prefs (
  id uuid primary key references public.profiles (id) on delete cascade,
  age_min smallint not null default 18 check (age_min between 18 and 80),
  age_max smallint not null default 60 check (age_max between 18 and 80),
  religions text[] not null default '{}' check (cardinality(religions) <= 12),
  states text[] not null default '{}' check (cardinality(states) <= 40),
  marital public.marital_status[] not null default '{}',
  updated_at timestamptz not null default now(),
  check (age_min <= age_max)
);
create trigger partner_prefs_updated_at before update on public.partner_prefs
  for each row execute function public.set_updated_at();
alter table public.partner_prefs enable row level security;
create policy partner_prefs_own on public.partner_prefs
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
