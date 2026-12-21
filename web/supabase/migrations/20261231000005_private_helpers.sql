-- The small helper functions the database rules use (is_matched, is_blocked, is_member and others)
-- run with owner rights, and Supabase lets anyone call public functions through its API. So, before
-- this, anyone could ask "are A and B matched?", "did A block B?", "how many interests did A send
-- today?" or "is A on Gold?" about any two people. Now a helper only answers about yourself (or a
-- pair you are part of); the server and the PremSetu team still get every answer. Same names and
-- arguments, so every rule that uses them keeps working.

-- Whether the caller may hear about this person: it is them, or the server, or an admin.
-- current_setting('role') is the caller's role (anon / authenticated / service_role) even inside these
-- owner-rights functions; a direct server connection without a role counts as the server.
create or replace function public.may_ask_about(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
           coalesce(nullif(current_setting('role', true), ''), 'none') not in ('anon', 'authenticated')
        or (uid is not null and auth.uid() is not null and uid = auth.uid())
        or exists (select 1 from public.admin_users where user_id = auth.uid()),
         false);
$$;
revoke all on function public.may_ask_about(uuid) from public;
grant execute on function public.may_ask_about(uuid) to anon, authenticated, service_role;

create or replace function public.is_admin(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select public.may_ask_about(uid) and exists (select 1 from public.admin_users where user_id = uid);
$$;

create or replace function public.is_member(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select public.may_ask_about(uid) and coalesce((
    select p.is_member and (m.plan_until is null or m.plan_until > now())
      from public.profiles p left join public.memberships m on m.user_id = p.id
     where p.id = uid), false);
$$;

create or replace function public.is_registered(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select public.may_ask_about(uid) and exists (select 1 from public.memberships where user_id = uid and registered_at is not null);
$$;

create or replace function public.interest_limit(uid uuid default auth.uid()) returns int
language sql stable security definer set search_path = public as $$
  select case when not public.may_ask_about(uid) then 0
              when exists (select 1 from public.memberships
                            where user_id = uid and plan in ('gold', 'setu_sathi') and plan_until > now()) then 40
              else 20 end;
$$;

create or replace function public.interests_sent_today(uid uuid default auth.uid()) returns int
language sql stable security definer set search_path = public as $$
  select case when public.may_ask_about(uid)
              then (select count(*)::int from public.interests where from_id = uid and created_at > now() - interval '1 day')
              else 0 end;
$$;

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null
     and (public.may_ask_about(a) or public.may_ask_about(b))
     and exists (
       select 1 from public.blocks
        where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create or replace function public.is_matched(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (public.may_ask_about(a) or public.may_ask_about(b))
     and exists (
       select 1 from public.interests
        where status = 'accepted'
          and ((from_id = a and to_id = b) or (from_id = b and to_id = a)));
$$;
