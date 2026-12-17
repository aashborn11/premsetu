-- Round 13: "Who sees my photo": all members (as before), or only people I have matched with.
-- Shaadi.com and others offer this; for many families it decides whether they put a photo up at all.

alter table public.profiles add column photo_visibility text not null default 'members'
  constraint profiles_photo_visibility check (photo_visibility in ('members', 'matches'));

-- May the signed-in person see this profile's photo? Only answers the photo rule; the caller
-- must still be allowed to read the profile itself (RLS on profiles). Owner and admins always may.
create or replace function public.photo_visible(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select p.id = auth.uid()
        or public.is_admin()
        or (p.photo_visibility = 'members' and public.is_member())
        or (p.photo_visibility = 'matches' and public.is_member() and public.is_matched(auth.uid(), p.id))
      from public.profiles p where p.id = pid), false);
$$;
revoke all on function public.photo_visible(uuid) from public, anon;
grant execute on function public.photo_visible(uuid) to authenticated;

-- The public card may say the photo is for matches only (so nobody is promised a photo they
-- will not get). New column goes last, as create or replace view requires.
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
         p.photo_visibility = 'matches' as photo_for_matches
    from public.profiles p
   where p.status = 'approved'
     and not public.is_blocked(auth.uid(), p.id);

-- Changing who sees the photo is a privacy setting, not a profile change: it must not send a
-- live profile back to review. Same guard as before, with that one column left out of the comparison.
create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = public as $$
declare
  same public.profiles;
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.is_member := false;
    new.member_since := null;
    return new;
  end if;
  new.is_member := old.is_member;
  new.member_since := old.member_since;
  new.consent_at := old.consent_at;
  new.created_at := old.created_at;
  -- Owner may move draft -> pending_review (submit) or hide/unhide; nothing else.
  if new.status is distinct from old.status then
    if not (
      (old.status = 'draft' and new.status = 'pending_review') or
      (old.status in ('approved', 'pending_review') and new.status = 'hidden') or
      (old.status = 'hidden' and new.status = 'pending_review')
    ) then
      new.status := old.status;
    end if;
  elsif old.status = 'approved' then
    same := old;
    same.photo_visibility := new.photo_visibility;
    if row(new.*) is distinct from row(same.*) then
      -- A real change to a live profile goes back to the review queue.
      -- (Fires before profiles_updated_at, so updated_at is still unchanged here.)
      new.status := 'pending_review';
    end if;
  end if;
  return new;
end $$;
