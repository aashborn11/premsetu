-- A short PremSetu ID for every profile (PS10001, PS10002, ...), easy to say on the phone or write
-- on a biodata: "see profile PS10234". Given by the database, never chosen by the member.

create sequence if not exists public.profile_ref_seq start 10001;

-- A volatile default fills every existing row with its own number.
alter table public.profiles add column if not exists ref int not null default nextval('public.profile_ref_seq');
alter table public.profiles add constraint profiles_ref_key unique (ref);

-- Nobody picks or changes the number: a new profile always takes the next one, and an update keeps
-- the old one. Named to run before profiles_guard, so a try to change it never sends a profile back
-- to review.
create or replace function public.profiles_ref_lock() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.ref := nextval('public.profile_ref_seq');
  else
    new.ref := old.ref;
  end if;
  return new;
end $$;

create trigger profiles_aa_ref_lock before insert or update on public.profiles
  for each row execute function public.profiles_ref_lock();

-- Public cards carry the ID too (same rows and rules as before; the new column goes last).
create or replace view public.profile_cards with (security_barrier = true) as
  select p.id,
         split_part(p.full_name, ' ', 1) as first_name,
         p.gender,
         date_part('year', age(p.date_of_birth))::int as age,
         p.city,
         p.state,
         p.religion,
         p.profession,
         p.photo_path is not null as has_photo,
         p.photo_visibility = 'matches' as photo_for_matches,
         p.ref
    from public.profiles p
   where p.status = 'approved'
     and not public.is_blocked(auth.uid(), p.id);
