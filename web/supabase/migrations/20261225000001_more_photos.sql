-- Round 16: up to 4 more photos per profile (the main photo stays on profiles.photo_path).
-- Same rules as the main photo: own folder only, seen only by whoever may see the main photo,
-- and a new photo on a live profile goes back to the team for a check.

create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  path text not null unique,
  created_at timestamptz not null default now(),
  constraint profile_photos_own_folder
    check (path ~ ('^' || profile_id::text || '/extra-[0-9]+\.(jpg|png|webp)$'))
);
create index profile_photos_profile on public.profile_photos (profile_id, created_at);

alter table public.profile_photos enable row level security;
-- Read: the owner, admins, or anyone who may read the profile (RLS on profiles, inside the
-- subquery) *and* may see its photos (photo_visible: members, or only matches).
create policy profile_photos_read on public.profile_photos for select to authenticated using (
  profile_id = auth.uid() or public.is_admin()
  or (public.photo_visible(profile_id) and exists (select 1 from public.profiles p where p.id = profile_id))
);
create policy profile_photos_owner_insert on public.profile_photos
  for insert to authenticated with check (profile_id = auth.uid());
create policy profile_photos_owner_delete on public.profile_photos
  for delete to authenticated using (profile_id = auth.uid());

-- Column grants (RLS checks rows, not columns): add a path, or delete. Never edit.
revoke all on public.profile_photos from anon, authenticated;
grant select on public.profile_photos to authenticated;
grant insert (path) on public.profile_photos to authenticated;
grant delete on public.profile_photos to authenticated;

-- At most 4, and a new photo on a live profile is checked again by the team.
create or replace function public.profile_photos_added() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.profile_photos where profile_id = new.profile_id) > 4 then
    raise exception 'A profile can have at most 4 more photos' using errcode = 'check_violation';
  end if;
  -- Runs as the table owner, so the profiles guard lets this status change through.
  if not public.is_admin() then
    update public.profiles set status = 'pending_review' where id = new.profile_id and status = 'approved';
  end if;
  return new;
end $$;
create trigger profile_photos_added after insert on public.profile_photos
  for each row execute function public.profile_photos_added();
