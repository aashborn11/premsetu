-- Round 17: the "at most 4 more photos" check could be raced: two uploads in the same moment each
-- counted 4 (neither saw the other's row) and both got in. Lock the profile row first, so the
-- second upload waits for the first and then counts 5.
create or replace function public.profile_photos_added() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.profiles where id = new.profile_id for update;
  if (select count(*) from public.profile_photos where profile_id = new.profile_id) > 4 then
    raise exception 'A profile can have at most 4 more photos' using errcode = 'check_violation';
  end if;
  -- Runs as the table owner, so the profiles guard lets this status change through.
  if not public.is_admin() then
    update public.profiles set status = 'pending_review' where id = new.profile_id and status = 'approved';
  end if;
  return new;
end $$;
