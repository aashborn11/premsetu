-- Round 2: blocking, a shortlist, an interest limit, and report handling.
-- Everything is enforced here, so the website code cannot get it wrong.

-- ── Blocks ──────────────────────────────────────────────────────────────────
-- A block hides two people from each other everywhere, in both directions,
-- and ends any interest or match between them.
create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
create policy blocks_own on public.blocks
  for all to authenticated
  using (blocker_id = auth.uid())
  with check (blocker_id = auth.uid());

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and exists (
    select 1 from public.blocks
     where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create or replace function public.blocks_end_interests() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.interests
   where (from_id = new.blocker_id and to_id = new.blocked_id)
      or (from_id = new.blocked_id and to_id = new.blocker_id);
  delete from public.shortlist where user_id = new.blocker_id and profile_id = new.blocked_id;
  return new;
end $$;

-- Members no longer see people who blocked them or whom they blocked.
drop policy profiles_member_read on public.profiles;
create policy profiles_member_read on public.profiles
  for select to authenticated
  using (status = 'approved' and public.is_member() and not public.is_blocked(auth.uid(), id));

create or replace view public.profile_cards with (security_barrier = true) as
  select p.id,
         split_part(p.full_name, ' ', 1) as first_name,
         p.gender,
         date_part('year', age(p.date_of_birth))::int as age,
         p.city,
         p.state,
         p.religion,
         p.profession,
         p.photo_path is not null as has_photo
    from public.profiles p
   where p.status = 'approved'
     and not public.is_blocked(auth.uid(), p.id);

drop policy contacts_matched_member_read on public.profile_contacts;
create policy contacts_matched_member_read on public.profile_contacts
  for select to authenticated
  using (public.is_member() and public.is_matched(auth.uid(), id) and not public.is_blocked(auth.uid(), id));

-- ── Interest limit (spam) and blocks ────────────────────────────────────────
create or replace function public.interests_sent_today(uid uuid default auth.uid()) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.interests where from_id = uid and created_at > now() - interval '1 day';
$$;

drop policy interests_member_send on public.interests;
create policy interests_member_send on public.interests
  for insert to authenticated
  with check (
    from_id = auth.uid()
    and status = 'pending'
    and public.is_member()
    and public.interests_sent_today() < 20
    and not public.is_blocked(auth.uid(), to_id)
    and exists (
      select 1 from public.profiles me, public.profiles them
       where me.id = auth.uid() and them.id = to_id
         and them.status = 'approved' and them.gender = me.seeking
    )
  );

-- ── Shortlist ───────────────────────────────────────────────────────────────
-- Anyone signed in may save profiles they can see (members and non-members).
create table public.shortlist (
  user_id uuid not null references public.profiles (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, profile_id),
  check (user_id <> profile_id)
);
alter table public.shortlist enable row level security;
create policy shortlist_own_read on public.shortlist
  for select to authenticated using (user_id = auth.uid());
create policy shortlist_own_delete on public.shortlist
  for delete to authenticated using (user_id = auth.uid());
create policy shortlist_own_insert on public.shortlist
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.profile_cards c, public.profiles me
       where c.id = profile_id and me.id = auth.uid() and c.gender = me.seeking
    )
  );

create trigger blocks_end_interests after insert on public.blocks
  for each row execute function public.blocks_end_interests();

-- ── Reports ─────────────────────────────────────────────────────────────────
-- One open report per person per profile (repeat clicks do nothing).
create unique index reports_one_open on public.reports (reporter_id, reported_id) where resolved_at is null;

-- Admin closes a report, optionally hiding the profile. Logged.
create or replace function public.admin_resolve_report(p_id uuid, p_hide boolean, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_target uuid;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.reports set resolved_at = now() where id = p_id and resolved_at is null
  returning reported_id into v_target;
  if v_target is null then
    return;
  end if;
  if p_hide then
    update public.profiles set status = 'hidden' where id = v_target;
  end if;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (auth.uid(), case when p_hide then 'report.resolved_hidden' else 'report.dismissed' end, v_target,
          jsonb_build_object('report', p_id, 'note', p_note));
end $$;
revoke all on function public.admin_resolve_report(uuid, boolean, text) from public, anon;
grant execute on function public.admin_resolve_report(uuid, boolean, text) to authenticated;
