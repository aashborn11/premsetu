-- The tick next to a name means something again (Round 422): the team has seen the ID and address, matched the photo and
-- spoken to the family. Until now every approved profile carried it. team_checks itself stays closed: these two answer only
-- about profiles the caller may already see, and never say when a check was done or by whom.

-- All four checks done? Anyone who can see the public card may know.
create or replace function public.is_checked(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (exists (select 1 from public.profile_cards c where c.id = uid) or uid = auth.uid())
     and (select count(*) from public.team_checks k where k.user_id = uid and k.kind in ('id', 'address', 'photo', 'call')) = 4;
$$;
revoke all on function public.is_checked(uuid) from public;
grant execute on function public.is_checked(uuid) to anon, authenticated, service_role;

-- Which checks are done, for signed-in people looking at a profile (and for your own).
create or replace function public.checks_of(uid uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(k.kind order by array_position(array['id', 'address', 'photo', 'call', 'visit'], k.kind)), '{}')
    from public.team_checks k
   where k.user_id = uid
     and auth.uid() is not null
     and (uid = auth.uid() or exists (select 1 from public.profile_cards c where c.id = uid));
$$;
revoke all on function public.checks_of(uuid) from public, anon;
grant execute on function public.checks_of(uuid) to authenticated, service_role;
