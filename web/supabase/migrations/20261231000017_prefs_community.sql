-- Partner preference (Dec 21): a community the family would like (free text, part match), members only.
alter table public.partner_prefs add column community text check (community is null or char_length(community) between 1 and 40);
