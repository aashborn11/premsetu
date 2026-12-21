-- Two more partner preferences families ask for: leave out manglik profiles, and a shortest height.
alter table public.partner_prefs add column if not exists no_manglik boolean not null default false;
alter table public.partner_prefs add column if not exists min_height smallint check (min_height between 140 and 200);
