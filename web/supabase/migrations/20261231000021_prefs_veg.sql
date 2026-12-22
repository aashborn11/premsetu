-- Round 373: "vegetarian only" in partner preferences, which many families ask for first.
-- Vegetarian here means veg or vegan in the profile's diet. Same table rules as the rest of partner_prefs.
alter table public.partner_prefs add column if not exists veg_only boolean not null default false;
