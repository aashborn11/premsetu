-- Round 395: two more emails from the daily job.
-- 1. "New people who fit": once a week, only if the member switches it on (off by default). A count, never a name.
-- 2. "Your plan ends in a week": once per plan period. Plans never renew by themselves, so people should know.
alter table public.email_prefs add column on_people boolean not null default false;
grant insert (on_people), update (on_people) on public.email_prefs to authenticated;

-- What was sent when, so nothing goes twice. Server only.
create table public.mail_log (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  people_at timestamptz,
  plan_for timestamptz
);
alter table public.mail_log enable row level security;
revoke all on public.mail_log from public, anon, authenticated;
grant select on public.mail_log to service_role;

-- When a profile first went live (the team's first approval).
create index audit_log_live_idx on public.audit_log (target_id, at) where action = 'profile.status';

-- The same rules as "Suggested for you" (lib/data.ts suggestions): the extra choices count only while a plan is on.
create or replace function public.people_due(p_limit int default 200) returns table (user_id uuid, fresh int)
language sql stable security definer set search_path = public as $$
  select r.id, count(*)::int
    from public.email_prefs ep
    join public.profiles r on r.id = ep.id and r.status = 'approved'
    join public.partner_prefs w on w.id = r.id
    left join public.memberships m on m.user_id = r.id and m.plan_until > now()
    left join public.mail_log l on l.user_id = r.id
    join public.profiles p on p.status = 'approved' and p.id <> r.id and p.gender = r.seeking
     and public.age_of(p.id) between w.age_min and w.age_max
     and (cardinality(w.religions) = 0 or p.religion = any (w.religions))
     and (cardinality(w.states) = 0 or p.state = any (w.states))
     and (m.user_id is null or (
           (cardinality(w.marital) = 0 or p.marital_status = any (w.marital))
       and (not w.no_manglik or p.manglik is distinct from 'yes')
       and (w.min_height is null or p.height_cm >= w.min_height)
       and (w.community is null or strpos(lower(p.community), lower(w.community)) > 0)
       and (not w.veg_only or p.diet in ('veg', 'vegan'))))
   where ep.on_people
     and (l.people_at is null or l.people_at < now() - interval '6 days 12 hours')
     and (select min(a.at) from public.audit_log a where a.target_id = p.id and a.action = 'profile.status' and a.detail ->> 'status' = 'approved')
         > coalesce(l.people_at, now() - interval '7 days')
     and not exists (select 1 from public.interests i where (i.from_id = r.id and i.to_id = p.id) or (i.from_id = p.id and i.to_id = r.id))
     and not exists (select 1 from public.blocks b where (b.blocker_id = r.id and b.blocked_id = p.id) or (b.blocker_id = p.id and b.blocked_id = r.id))
   group by r.id
   order by r.id
   limit least(greatest(p_limit, 1), 1000)
$$;

create or replace function public.plan_end_due(p_limit int default 200) returns table (user_id uuid, plan text, until timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, m.plan, m.plan_until
    from public.memberships m
    left join public.mail_log l on l.user_id = m.user_id
   where m.plan is not null and m.plan_until > now() + interval '1 day' and m.plan_until <= now() + interval '7 days'
     -- (compared to the millisecond: that is all the server's clock values keep on the way there and back)
     and date_trunc('milliseconds', l.plan_for) is distinct from date_trunc('milliseconds', m.plan_until)
   order by m.plan_until
   limit least(greatest(p_limit, 1), 1000)
$$;

/* p_plan_until is given for the plan email; left out for the weekly one. */
create or replace function public.mail_sent(p_user uuid, p_plan_until timestamptz default null) returns void
language sql security definer set search_path = public as $$
  insert into public.mail_log (user_id, people_at, plan_for)
  values (p_user, case when p_plan_until is null then now() end, p_plan_until)
  on conflict (user_id) do update set
    people_at = coalesce(excluded.people_at, public.mail_log.people_at),
    plan_for = coalesce(excluded.plan_for, public.mail_log.plan_for)
$$;

revoke all on function public.people_due(int), public.plan_end_due(int), public.mail_sent(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.people_due(int), public.plan_end_due(int), public.mail_sent(uuid, timestamptz) to service_role;
