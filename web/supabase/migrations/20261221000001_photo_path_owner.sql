-- Round 9 security fix: a profile may only point at a photo in its own folder.
-- Before this, an owner could set photo_path to another person's file: their
-- private photo would then be served as this profile's photo, and "Remove photo"
-- (which deletes the file with the service key) would delete it.
update public.profiles set photo_path = null
 where photo_path is not null and photo_path not like id::text || '/%';
alter table public.profiles add constraint profiles_photo_own_folder
  check (photo_path is null or photo_path ~ ('^' || id::text || '/main-[0-9]+\.(jpg|png|webp)$'));

-- Same lesson as round 8 (RLS checks rows, not columns): write only what the app writes.
-- Reports: a report could be filed already "resolved", hiding it from the admin queue.
revoke insert, update on public.reports from anon, authenticated;
grant insert (reporter_id, reported_id, reason) on public.reports to authenticated;
-- Blocks: a block could be moved to another person without ending interests with them.
revoke insert, update on public.blocks from anon, authenticated;
grant insert (blocker_id, blocked_id) on public.blocks to authenticated;
-- Shortlist: insert only, never edited.
revoke insert, update on public.shortlist from anon, authenticated;
grant insert (user_id, profile_id) on public.shortlist to authenticated;
