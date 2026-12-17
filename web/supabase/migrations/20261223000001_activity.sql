-- Round 14: "Active today / this week". Big matrimony sites show it; it tells members who is still looking.
-- Kept coarse on purpose: only the date (never the time) is stored, and members only ever see a bucket
-- (today, this week, last two weeks). Its own table, because touching profiles would send a live profile
-- back to review and change "recently updated".

create table public.activity (
  id uuid primary key references public.profiles (id) on delete cascade,
  last_active date not null default current_date
);
alter table public.activity enable row level security;
-- No policies and no grants: nobody reads or writes the table directly, only through the two functions.
revoke all on public.activity from anon, authenticated;

-- Called on each signed-in page load; writes at most once a day.
create or replace function public.touch_active() returns void
language sql volatile security definer set search_path = public as $$
  insert into public.activity (id)
  select auth.uid() where exists (select 1 from public.profiles where id = auth.uid())
  on conflict (id) do update set last_active = current_date
   where public.activity.last_active < current_date;
$$;

-- Days since a person was last active, but only 0–14, only for members (or the person themself).
-- Anything older, or anyone else asking, gets null: no history, no exact times.
create or replace function public.active_days(pid uuid) returns int
language sql stable security definer set search_path = public as $$
  select case
           when (public.is_member() or pid = auth.uid()) and current_date - a.last_active <= 14
           then current_date - a.last_active
         end
    from public.activity a where a.id = pid;
$$;

revoke all on function public.touch_active() from public, anon;
revoke all on function public.active_days(uuid) from public, anon;
grant execute on function public.touch_active() to authenticated;
grant execute on function public.active_days(uuid) to authenticated;
