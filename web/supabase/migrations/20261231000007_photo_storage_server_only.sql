-- Photos are only ever written by the server, after it checks the file (a real JPG, PNG or WebP,
-- at most 5 MB, a sane size) and strips hidden camera data such as GPS location. Members could still
-- upload straight into their own storage folder through Supabase's API, skipping those checks, and
-- point their profile at that file. Now:
-- 1) members have no direct access to the photo bucket at all (the server uses its own key), and
-- 2) a profile's main photo path must be a file the server named, in that member's own folder.

drop policy if exists photos_owner_write on storage.objects;
drop policy if exists photos_owner_update on storage.objects;
drop policy if exists photos_owner_delete on storage.objects;
drop policy if exists photos_owner_read on storage.objects;

alter table public.profiles add constraint profiles_photo_path_own
  check (photo_path is null or photo_path ~ ('^' || id::text || '/main-[0-9]+\.(jpg|png|webp)$'));
