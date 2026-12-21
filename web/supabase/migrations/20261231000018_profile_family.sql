-- Round 354: family details, a usual part of an Indian biodata: what the parents do, and how many brothers and sisters.
-- Short free text for the parents (no contact details, checked by the app and here), and small counts.
alter table public.profiles
  add column if not exists father_work text check (father_work is null or char_length(father_work) between 1 and 60),
  add column if not exists mother_work text check (mother_work is null or char_length(mother_work) between 1 and 60),
  add column if not exists brothers smallint check (brothers is null or brothers between 0 and 9),
  add column if not exists sisters smallint check (sisters is null or sisters between 0 and 9);

-- No phone numbers, emails or links in the parents' work (same rule as About, migration 20261231000009).
alter table public.profiles add constraint profiles_family_no_contact
  check (not public.has_contact(coalesce(father_work, '') || ' ' || coalesce(mother_work, ''))) not valid;

-- Members read profiles column by column (migration 20261231000012): add the new ones to that list.
grant select (father_work, mother_work, brothers, sisters) on public.profiles to authenticated;

-- A live profile that changes these goes back to review: profiles_guard compares whole rows, so nothing to add there.
