-- "Who viewed my profile" (Dec 21).
--  * The server records a view when a person with a live profile opens another live profile
--    (one row per pair, the time updated). Nobody can read or write the table directly.
--  * Members see who viewed them in the last 30 days; others see only how many this week.
--  * Anyone can turn it off: then their own visits are not recorded (and past ones are removed),
--    and, fairly, they do not see who viewed them either.
--  * Blocks are respected both ways; the team's visits are never recorded; rows older than 90 days go.
create table public.profile_views (
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  viewed_id uuid not null references public.profiles (id) on delete cascade,
  last_at timestamptz not null default now(),
  primary key (viewer_id, viewed_id),
  check (viewer_id <> viewed_id)
);
create index profile_views_viewed_idx on public.profile_views (viewed_id, last_at desc);
create index profile_views_age_idx on public.profile_views (last_at);
alter table public.profile_views enable row level security;
revoke all on public.profile_views from public, anon, authenticated;

create table public.view_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  hide_views boolean not null default false
);
alter table public.view_prefs enable row level security;
revoke all on public.view_prefs from public, anon, authenticated;

create or replace function public.hides_views(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select hide_views from public.view_prefs where user_id = uid), false)
$$;
revoke all on function public.hides_views(uuid) from public, anon, authenticated;

-- Server only (service role).
create or replace function public.record_view(p_viewer uuid, p_viewed uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_viewer = p_viewed
     or not exists (select 1 from public.profiles where id = p_viewer and status = 'approved')
     or not exists (select 1 from public.profiles where id = p_viewed and status = 'approved')
     or public.hides_views(p_viewer)
     or exists (select 1 from public.admin_users where user_id = p_viewer)
     or exists (select 1 from public.blocks b where (b.blocker_id = p_viewer and b.blocked_id = p_viewed)
                                                 or (b.blocker_id = p_viewed and b.blocked_id = p_viewer)) then
    return;
  end if;
  insert into public.profile_views (viewer_id, viewed_id) values (p_viewer, p_viewed)
    on conflict (viewer_id, viewed_id) do update set last_at = now();
  -- Keep the promise in the privacy notice: nothing older than 90 days, for anyone.
  delete from public.profile_views where last_at < now() - interval '90 days';
end $$;
revoke all on function public.record_view(uuid, uuid) from public, anon, authenticated;
grant execute on function public.record_view(uuid, uuid) to service_role;

-- Who viewed me (members, not hiding their own views). Newest first.
create or replace function public.my_viewers() returns table (viewer_id uuid, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select v.viewer_id, v.last_at
    from public.profile_views v
    join public.profiles p on p.id = v.viewer_id and p.status = 'approved'
   where v.viewed_id = auth.uid()
     and public.is_member(auth.uid())
     and not public.hides_views(auth.uid())
     and not exists (select 1 from public.blocks b where (b.blocker_id = auth.uid() and b.blocked_id = v.viewer_id)
                                                      or (b.blocker_id = v.viewer_id and b.blocked_id = auth.uid()))
     and v.last_at > now() - interval '30 days'
   order by v.last_at desc
   limit 50
$$;

-- How many viewed me this week (anyone signed in, unless hiding their own views).
create or replace function public.my_view_count() returns int
language sql stable security definer set search_path = public as $$
  select case when public.hides_views(auth.uid()) then 0 else (
    select count(*)::int
      from public.profile_views v
      join public.profiles p on p.id = v.viewer_id and p.status = 'approved'
     where v.viewed_id = auth.uid()
       and not exists (select 1 from public.blocks b where (b.blocker_id = auth.uid() and b.blocked_id = v.viewer_id)
                                                        or (b.blocker_id = v.viewer_id and b.blocked_id = auth.uid()))
       and v.last_at > now() - interval '7 days') end
$$;

-- My own setting, and the profiles I viewed (for my data download).
create or replace function public.my_hide_views() returns boolean
language sql stable security definer set search_path = public as $$ select public.hides_views(auth.uid()) $$;

create or replace function public.set_hide_views(p_hide boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign in' using errcode = '42501'; end if;
  insert into public.view_prefs (user_id, hide_views) values (auth.uid(), p_hide)
    on conflict (user_id) do update set hide_views = excluded.hide_views;
  if p_hide then delete from public.profile_views where viewer_id = auth.uid(); end if;
end $$;

create or replace function public.my_views_made() returns table (viewed_id uuid, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  select viewed_id, last_at from public.profile_views where viewer_id = auth.uid() order by last_at desc
$$;

revoke all on function public.my_viewers(), public.my_view_count(), public.my_hide_views(), public.set_hide_views(boolean), public.my_views_made()
  from public, anon;
grant execute on function public.my_viewers(), public.my_view_count(), public.my_hide_views(), public.set_hide_views(boolean), public.my_views_made()
  to authenticated;
