-- Birth details for the kundali and Guna Milan. Private: only the owner (and admins) can read them.
-- Never shown to other members; the server works out Guna Milan from them and shows only the result.
create table public.birth_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  birth_time time,                      -- null: time not known (no ascendant or houses)
  birth_place text not null check (birth_place ~ '^[a-z]{2,30}$'),   -- a city id from the app's list
  updated_at timestamptz not null default now()
);
alter table public.birth_details enable row level security;
create policy birth_owner_read on public.birth_details for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy birth_owner_insert on public.birth_details for insert to authenticated with check (user_id = auth.uid());
create policy birth_owner_update on public.birth_details for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy birth_owner_delete on public.birth_details for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.birth_details to authenticated;

-- Jyotish Baba: questions asked a day, per person. Written only by the server.
create table public.astro_usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Kolkata')::date,
  asked int not null default 0 check (asked >= 0),
  primary key (user_id, day)
);
alter table public.astro_usage enable row level security;
create policy astro_usage_owner_read on public.astro_usage for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.astro_usage from anon, authenticated;

-- Takes one question from today's allowance; false when the day's limit is used up.
create or replace function public.astro_take(p_user uuid, p_limit int) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date; v_n int;
begin
  insert into public.astro_usage (user_id, day, asked) values (p_user, v_today, 0)
  on conflict (user_id, day) do nothing;
  update public.astro_usage set asked = asked + 1
   where user_id = p_user and day = v_today and asked < p_limit
   returning asked into v_n;
  return v_n is not null;
end $$;
revoke all on function public.astro_take(uuid, int) from public, anon, authenticated;
grant execute on function public.astro_take(uuid, int) to service_role;

-- The written love-and-marriage reading, kept so the page does not ask the AI again on every visit.
-- key = a hash of the birth details it was written for; a new key when they change.
create table public.astro_readings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  key text not null check (char_length(key) <= 64),
  lang text not null check (lang in ('en', 'hi')),
  body text not null check (char_length(body) <= 12000),
  created_at timestamptz not null default now(),
  primary key (user_id, key, lang)
);
alter table public.astro_readings enable row level security;
create policy astro_readings_owner_read on public.astro_readings for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.astro_readings from anon, authenticated;

-- Visitors (anon) get nothing at all from these tables, not even an empty read.
revoke all on public.birth_details, public.astro_usage, public.astro_readings from anon;
