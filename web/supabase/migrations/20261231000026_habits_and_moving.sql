-- Round 415: the three questions families ask on the first call and that no profile answered:
-- smoking, drinking, and whether the person would move city after marriage. All optional.
alter table public.profiles
  add column if not exists smokes text check (smokes is null or smokes in ('no', 'sometimes', 'yes')),
  add column if not exists drinks text check (drinks is null or drinks in ('no', 'sometimes', 'yes')),
  add column if not exists moves text check (moves is null or moves in ('yes', 'maybe', 'no'));

-- Members read profiles column by column (migration 20261231000012): add the new ones to that list.
-- Visitors read public.profile_cards, which does not carry them. A change on a live profile goes back to
-- review like any other: profiles_guard compares whole rows.
grant select (smokes, drinks, moves) on public.profiles to authenticated;
