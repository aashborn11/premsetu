-- Serious fix. Supabase gives anon and authenticated full rights on every new table and view in public,
-- and relies on row level security. profile_cards is a view owned by the database owner, so writes
-- through it skipped the profiles table's rules: anyone, even a visitor with the public API key, could
-- change the city, state, religion, profession or gender shown on any live profile. Found in the Dec 21
-- security sweep; the view was meant to be read-only from the start. Now it is.
revoke insert, update, delete, truncate on public.profile_cards from public, anon, authenticated;
grant select on public.profile_cards to anon, authenticated;

-- The PremSetu ID counter: only the database's own trigger uses it.
alter function public.profiles_ref_lock() security definer;
revoke all on sequence public.profile_ref_seq from public, anon, authenticated;
-- New rows get their ID from the trigger, so the column needs no default (a default would run as the caller).
alter table public.profiles alter column ref drop default;
