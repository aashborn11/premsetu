-- Phone numbers, emails and links are kept out of the "about" text and interest notes by the app.
-- Someone calling Supabase's API directly would skip the app, so the database now refuses the plain
-- cases too: 10 or more digits in a row (spaces, dashes, dots and brackets ignored, Hindi digits
-- counted), an email address, or a web or WhatsApp/Telegram link. (The app also catches numbers
-- spelled out in words; that stays in the app.) NOT VALID: checks new and changed rows only.
create or replace function public.has_contact(t text) returns boolean
language sql immutable set search_path = public as $$
  select t is not null and (
       regexp_replace(translate(t, '०१२३४५६७८९', '0123456789'), '[[:space:]().+_/*#·•|-]', '', 'g') ~ '[0-9]{10,}'
    or t ~* '[^[:space:]@]+@[^[:space:]@]+\.[a-z]{2,}'
    or t ~* '(https?://|www\.|wa\.me/|t\.me/)'
  );
$$;

alter table public.interests add constraint interests_note_no_contact check (not public.has_contact(note)) not valid;
alter table public.profiles add constraint profiles_about_no_contact check (not public.has_contact(about)) not valid;
alter table public.profiles add constraint profiles_prompts_no_contact check (not public.has_contact(prompts::text)) not valid;
