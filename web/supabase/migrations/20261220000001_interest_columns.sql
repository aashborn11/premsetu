-- Round 8: lock down which interest columns people can write, and add a note.
--
-- Security fix: the update policy let the receiver change any column as long as
-- to_id stayed theirs. Through the Supabase API they could set from_id to anyone
-- and status to 'accepted', faking a match and reading that person's phone.
-- The insert policy also let a sender backdate created_at to dodge the daily limit.
-- Column privileges close both: people may only write the columns the app uses.

alter table public.interests
  add column note text check (note is null or char_length(note) between 1 and 300);

revoke insert, update on public.interests from anon, authenticated;
grant insert (from_id, to_id, note) on public.interests to authenticated;
grant update (status, responded_at) on public.interests to authenticated;
