-- Round 359: when a live profile is edited it goes back to the review queue. The team now sees which parts
-- changed, so a phone number slipped into one field is not missed. Worked out here, in the trigger, so the
-- owner cannot hide a change. Not readable by members (not in the column list of migration 20261231000012).
alter table public.profiles add column if not exists review_changes text[];

create or replace function public.profiles_guard() returns trigger
language plpgsql set search_path = public as $$
declare
  same public.profiles;
  changed text[];
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    -- The team's decision (live, back to edit, hidden) closes the list of changes.
    if tg_op = 'UPDATE' and new.status is distinct from 'pending_review' then new.review_changes := null; end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'draft';
    new.is_member := false;
    new.member_since := null;
    new.review_changes := null;
    return new;
  end if;
  new.is_member := old.is_member;
  new.member_since := old.member_since;
  new.consent_at := old.consent_at;
  new.created_at := old.created_at;
  new.review_changes := old.review_changes;
  -- Owner may move draft -> pending_review (submit) or hide/unhide; nothing else.
  if new.status is distinct from old.status then
    if not (
      (old.status = 'draft' and new.status = 'pending_review') or
      (old.status in ('approved', 'pending_review') and new.status = 'hidden') or
      (old.status = 'hidden' and new.status = 'pending_review')
    ) then
      new.status := old.status;
    end if;
  elsif old.status in ('approved', 'pending_review') then
    same := old;
    same.photo_visibility := new.photo_visibility;
    if row(new.*) is distinct from row(same.*) then
      select coalesce(array_agg(n.key order by n.key), '{}') into changed
        from jsonb_each(to_jsonb(new)) n
       where n.value is distinct from to_jsonb(old) -> n.key
         and n.key not in ('updated_at', 'status', 'review_changes', 'photo_visibility');
      if old.status = 'approved' then
        -- A real change to a live profile goes back to the review queue.
        -- (Fires before profiles_updated_at, so updated_at is still unchanged here.)
        new.status := 'pending_review';
        new.review_changes := changed;
      elsif old.review_changes is not null then
        -- Still waiting after an earlier edit: add to the list.
        new.review_changes := (select array_agg(distinct x order by x) from unnest(old.review_changes || changed) x);
      end if;
    end if;
  end if;
  return new;
end $$;

-- The team reads the lists through this helper (members have no right to the column itself).
create or replace function public.admin_review_changes()
returns table (id uuid, changes text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query select p.id, p.review_changes from public.profiles p where p.status = 'pending_review' and p.review_changes is not null;
end $$;
revoke all on function public.admin_review_changes() from public, anon;
grant execute on function public.admin_review_changes() to authenticated, service_role;
