-- Daily reminder (Dec 21): people who have interest waiting for more than a day get one short email,
-- at most every 3 days, if they did not turn interest emails off. Server only.
create table public.digest_log (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_sent timestamptz not null default now()
);
alter table public.digest_log enable row level security;
revoke all on public.digest_log from public, anon, authenticated;

-- Who should get a reminder now, and how many are waiting for each.
create or replace function public.digest_due(p_limit int default 500) returns table (user_id uuid, waiting int)
language sql stable security definer set search_path = public as $$
  select r.id, count(*)::int
    from public.interests i
    join public.profiles r on r.id = i.to_id and r.status = 'approved'
    join public.profiles f on f.id = i.from_id and f.status = 'approved'
    left join public.email_prefs ep on ep.id = r.id
    left join public.digest_log d on d.user_id = r.id
   where i.status = 'pending'
     and i.created_at < now() - interval '1 day'
     and coalesce(ep.on_interest, true)
     and (d.last_sent is null or d.last_sent < now() - interval '3 days')
     and not exists (select 1 from public.blocks b where (b.blocker_id = r.id and b.blocked_id = f.id)
                                                      or (b.blocker_id = f.id and b.blocked_id = r.id))
   group by r.id
   order by r.id
   limit least(greatest(p_limit, 1), 1000)
$$;

create or replace function public.digest_sent(p_user uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.digest_log (user_id, last_sent) values (p_user, now())
    on conflict (user_id) do update set last_sent = now()
$$;

revoke all on function public.digest_due(int), public.digest_sent(uuid) from public, anon, authenticated;
grant execute on function public.digest_due(int), public.digest_sent(uuid) to service_role;
