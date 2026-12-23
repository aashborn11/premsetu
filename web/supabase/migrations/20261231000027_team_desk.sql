-- Round 418: the rest of the admin panel. Until now the team could review, resolve reports, confirm UPI and see call backs,
-- but could not list people, open one person's record, note that an ID was seen or a family was called, write down money
-- paid by hand, or record a refund. Everything here answers the team only and is written to the audit log.

-- ── The second sign-in step, checked by the database too ─────────────────────
-- The site asks team accounts for two-step sign-in, but Supabase also has its own API: with only the password someone could
-- have asked it as the team. A token that says "one step only" (aal1) no longer counts as the team anywhere.
create or replace function public.second_step_ok() returns boolean
language sql stable set search_path = public as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'aal', 'aal2') = 'aal2';
$$;
revoke all on function public.second_step_ok() from public, anon;
grant execute on function public.second_step_ok() to authenticated, service_role;

create or replace function public.may_ask_about(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
           coalesce(nullif(current_setting('role', true), ''), 'none') not in ('anon', 'authenticated')
        or (uid is not null and auth.uid() is not null and uid = auth.uid())
        or (public.second_step_ok() and exists (select 1 from public.admin_users where user_id = auth.uid())),
         false);
$$;

create or replace function public.is_admin(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select public.may_ask_about(uid)
     and (uid is distinct from auth.uid() or public.second_step_ok())
     and exists (select 1 from public.admin_users where user_id = uid);
$$;

-- Whose phone number the team may read. Everyone's, on a real site. (The public demo narrows this to its sample people,
-- because there anyone can open the sample team account: see demo-seed.sql.)
create or replace function public.team_sees_contact(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_id is not null and public.is_admin();
$$;
revoke all on function public.team_sees_contact(uuid) from public, anon;
grant execute on function public.team_sees_contact(uuid) to authenticated, service_role;
drop policy contacts_admin_read on public.profile_contacts;
create policy contacts_admin_read on public.profile_contacts
  for select to authenticated using (public.team_sees_contact(id));

-- ── What the team checked, by hand ───────────────────────────────────────────
-- Only that it was done, when and by whom. Never a number or a copy of the document.
create table public.team_checks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('id', 'address', 'photo', 'call', 'visit')),
  at timestamptz not null default now(),
  by_id uuid,
  primary key (user_id, kind)
);
alter table public.team_checks enable row level security;
create policy team_checks_owner_or_admin_read on public.team_checks
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke all on public.team_checks from public, anon, authenticated;
grant select (user_id, kind, at) on public.team_checks to authenticated;

create or replace function public.admin_set_check(p_id uuid, p_kind text, p_done boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if p_done then
    insert into public.team_checks (user_id, kind, by_id) values (p_id, p_kind, auth.uid()) on conflict do nothing;
  else
    delete from public.team_checks where user_id = p_id and kind = p_kind;
  end if;
  if found then
    insert into public.audit_log (actor_id, action, target_id, detail)
    values (auth.uid(), case when p_done then 'check.done' else 'check.undone' end, p_id, jsonb_build_object('check', p_kind));
  end if;
end $$;

-- ── Short notes about a family ("call after 6", "wants a home visit") ────────
create table public.team_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  at timestamptz not null default now(),
  by_id uuid
);
create index team_notes_user_idx on public.team_notes (user_id, at desc);
alter table public.team_notes enable row level security;
revoke all on public.team_notes from public, anon, authenticated;

create or replace function public.admin_add_note(p_id uuid, p_body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  insert into public.team_notes (user_id, body, by_id) values (p_id, btrim(p_body), auth.uid());
  insert into public.audit_log (actor_id, action, target_id) values (auth.uid(), 'note.added', p_id);
end $$;

create or replace function public.admin_remove_note(p_note uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  delete from public.team_notes where id = p_note returning user_id into v_user;
  if v_user is not null then
    insert into public.audit_log (actor_id, action, target_id) values (auth.uid(), 'note.removed', v_user);
  end if;
end $$;

-- ── Money taken by hand, and money given back ────────────────────────────────
alter table public.payments
  add column refunded_at timestamptz,
  add column refund_note text check (refund_note is null or char_length(refund_note) <= 300),
  add constraint payments_refund_was_paid check (refunded_at is null or paid_at is not null);

-- Cash at the office or a camp, or a bank transfer the team has seen. The price comes from the server. Switches on what was
-- bought, exactly like any other payment. Returns the order number, or null when there was nothing to pay for.
create or replace function public.admin_record_payment(p_id uuid, p_product text, p_amount int, p_note text default null) returns text
language plpgsql security definer set search_path = public as $$
declare v_order text := 'ps_' || replace(gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if p_product not in ('registration', 'silver', 'gold', 'setu_sathi') then raise exception 'unknown product' using errcode = '22023'; end if;
  perform 1 from public.profiles where id = p_id for update; -- two presses at once wait for each other
  if not found then return null; end if;
  if p_product = 'registration' and exists (select 1 from public.memberships where user_id = p_id and registered_at is not null) then return null; end if;
  insert into public.payments (user_id, provider, provider_order_id, amount_paise, product, review_note)
  values (p_id, 'office', v_order, p_amount, p_product, nullif(btrim(left(p_note, 300)), ''));
  perform public.complete_payment(v_order);
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (auth.uid(), 'payment.by_hand', p_id, jsonb_build_object('order', v_order, 'product', p_product, 'rupees', p_amount / 100, 'note', p_note));
  return v_order;
end $$;

-- Records that the money went back (the team sends it from the bank or the gateway) and takes back what it bought: a plan
-- loses that plan's months, so a family charged twice keeps the time they did pay for.
create or replace function public.admin_refund_payment(p_order text, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  y public.payments;
  v_months int;
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  update public.payments set refunded_at = now(), refund_note = nullif(btrim(left(p_note, 300)), '')
   where provider_order_id = p_order and status = 'paid' and refunded_at is null returning * into y;
  if not found then return null; end if;
  if y.user_id is not null then
    v_months := case y.product when 'silver' then 3 when 'gold' then 6 when 'setu_sathi' then 12 end;
    if v_months is not null then
      update public.memberships
         set plan_until = greatest(now(), plan_until - make_interval(months => v_months))
       where user_id = y.user_id and plan_until > now();
    elsif not exists (select 1 from public.payments o where o.user_id = y.user_id and o.status = 'paid' and o.refunded_at is null) then
      if y.product = 'registration' then
        update public.memberships set registered_at = null where user_id = y.user_id;
      else -- the old one-time membership
        update public.profiles set is_member = false where id = y.user_id;
      end if;
    end if;
  end if;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (auth.uid(), 'payment.refunded', y.user_id, jsonb_build_object('order', p_order, 'product', y.product, 'rupees', y.amount_paise / 100, 'note', p_note));
  return y.user_id;
end $$;

-- ── People ───────────────────────────────────────────────────────────────────
-- One row per person with what the team sorts by. Not readable by anyone; the functions below read it.
create view public.team_people as
  select p.id, p.ref, p.full_name, p.gender::text as gender, date_part('year', age(p.date_of_birth))::int as age, p.city, p.state,
         p.status::text as status, p.managed_by::text as managed_by, p.photo_path is not null as has_photo, p.created_at, p.updated_at,
         m.registered_at, m.plan, m.plan_until,
         p.is_member and (m.plan_until is null or m.plan_until > now()) as member,
         (select count(*)::int from public.team_checks k where k.user_id = p.id and k.kind <> 'visit') as checks,
         (select count(*)::int from public.reports r where r.reported_id = p.id and r.resolved_at is null) as open_reports
    from public.profiles p left join public.memberships m on m.user_id = p.id;
revoke all on public.team_people from public, anon, authenticated;

-- Which list a person belongs to. One place, so a list and its number always agree.
create or replace function public.team_group(v public.team_people, g text) returns boolean
language sql stable set search_path = public as $$
  select case g
    when 'all' then true
    when 'new' then v.created_at > now() - interval '7 days'
    when 'unfinished' then v.status = 'draft'
    when 'paid' then v.status = 'draft' and v.registered_at is not null
    when 'waiting' then v.status = 'pending_review'
    when 'live' then v.status = 'approved'
    when 'hidden' then v.status = 'hidden'
    when 'unchecked' then v.status = 'approved' and v.checks < 4
    when 'noplan' then v.status = 'approved' and not v.member
    when 'ending' then v.member and v.plan_until < now() + interval '14 days'
    when 'sathi' then v.member and v.plan = 'setu_sathi'
    else false end;
$$;
revoke all on function public.team_group(public.team_people, text) from public, anon, authenticated;

create or replace function public.admin_people(p_group text, p_gender text, p_like text, p_digits text, p_ref int, p_limit int, p_offset int)
returns table (id uuid, ref int, full_name text, gender text, age int, city text, state text, status text, managed_by text, has_photo boolean,
               created_at timestamptz, updated_at timestamptz, registered_at timestamptz, plan text, plan_until timestamptz, member boolean,
               checks int, open_reports int, phone text, total int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select v.id, v.ref::int, v.full_name, v.gender, v.age, v.city, v.state, v.status, v.managed_by, v.has_photo, v.created_at, v.updated_at,
         v.registered_at, v.plan, v.plan_until, v.member, v.checks, v.open_reports,
         case when public.team_sees_contact(v.id) then c.phone end, (count(*) over ())::int
    from public.team_people v left join public.profile_contacts c on c.id = v.id
   where public.team_group(v, p_group)
     and (p_gender is null or v.gender = p_gender)
     and (p_like is null or v.full_name ilike p_like or v.city ilike p_like or v.ref = p_ref
          or (length(p_digits) >= 5 and public.team_sees_contact(v.id) and c.phone like '%' || p_digits || '%'))
   order by (v.ref = p_ref) desc nulls last,
            case when p_group = 'ending' then v.plan_until end asc,
            case when p_group = 'waiting' then v.updated_at end asc,
            v.created_at desc, v.ref desc
   limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

-- The numbers on the lists, and how the site is doing.
create or replace function public.admin_numbers() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  select jsonb_object_agg(g, n) into r from (
    select g, count(v.id) filter (where public.team_group(v, g))::int as n
      from unnest(array['all', 'new', 'unfinished', 'paid', 'waiting', 'live', 'hidden', 'unchecked', 'noplan', 'ending', 'sathi']) g
      left join public.team_people v on true group by g) x;
  return r || jsonb_build_object(
    'brides', (select count(*) from public.profiles where status = 'approved' and gender = 'female'),
    'grooms', (select count(*) from public.profiles where status = 'approved' and gender = 'male'),
    'members', (select count(*) from public.team_people where member),
    'matches7', (select count(*) from public.interests where status = 'accepted' and responded_at > now() - interval '7 days'),
    'interests7', (select count(*) from public.interest_sends where at > now() - interval '7 days'),
    'paid30', (select coalesce(sum(amount_paise), 0) from public.payments where status = 'paid' and refunded_at is null and paid_at > now() - interval '30 days'));
end $$;

-- One person's whole record for the team. Null when there is no such person.
create or replace function public.admin_person(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  select to_jsonb(v) || jsonb_build_object(
    'phone', case when public.team_sees_contact(v.id) then (select phone from public.profile_contacts where id = v.id) end,
    'contact_hidden', not public.team_sees_contact(v.id),
    'active_days', public.active_days(v.id),
    'missing', (select jsonb_build_object('city', p.city is null, 'about', p.about is null, 'photo', p.photo_path is null) from public.profiles p where p.id = v.id),
    'done', coalesce((select jsonb_object_agg(k.kind, k.at) from public.team_checks k where k.user_id = v.id), '{}'),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'at', n.at, 'by', b.full_name) order by n.at desc)
                from public.team_notes n left join public.profiles b on b.id = n.by_id where n.user_id = v.id), '[]'),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('order', y.provider_order_id, 'provider', y.provider, 'product', y.product, 'amount', y.amount_paise,
                  'status', y.status, 'created', y.created_at, 'paid', y.paid_at, 'utr', y.utr, 'note', y.review_note, 'refunded', y.refunded_at, 'refund_note', y.refund_note)
                  order by y.created_at desc) from public.payments y where y.user_id = v.id), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'reason', r.reason, 'at', r.created_at, 'closed', r.resolved_at, 'by', o.full_name, 'by_id', o.id)
                  order by r.created_at desc) from public.reports r join public.profiles o on o.id = r.reporter_id where r.reported_id = v.id), '[]'),
    'reported_others', (select count(*) from public.reports where reporter_id = v.id),
    'asked', (select jsonb_build_object('reasons', a.reasons, 'message', a.message, 'at', a.at) from public.review_replies a where a.user_id = v.id),
    'sent', (select count(*) from public.interests where from_id = v.id),
    'received', (select count(*) from public.interests where to_id = v.id),
    'matches', (select count(*) from public.interests where status = 'accepted' and v.id in (from_id, to_id)),
    'blocked_by', (select count(*) from public.blocks where blocked_id = v.id))
    into r from public.team_people v where v.id = p_id;
  return r;
end $$;

-- The log with names, newest first; for one person when p_id is given.
create or replace function public.admin_log(p_id uuid, p_team_only boolean, p_limit int, p_offset int)
returns table (at timestamptz, action text, detail jsonb, who text, target_id uuid, target text, total int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select a.at, a.action, a.detail,
         case when t.user_id is not null then coalesce(w.full_name, 'Team') when a.actor_id is null then 'PremSetu' else 'Member' end,
         a.target_id, p.full_name, (count(*) over ())::int
    from public.audit_log a
    left join public.admin_users t on t.user_id = a.actor_id
    left join public.profiles w on w.id = a.actor_id
    left join public.profiles p on p.id = a.target_id
   where (p_id is null or a.target_id = p_id) and (not p_team_only or t.user_id is not null)
   order by a.at desc, a.id desc
   limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

do $$
declare f text;
begin
  foreach f in array array['admin_set_check(uuid, text, boolean)', 'admin_add_note(uuid, text)', 'admin_remove_note(uuid)',
    'admin_record_payment(uuid, text, int, text)', 'admin_refund_payment(text, text)',
    'admin_people(text, text, text, text, int, int, int)', 'admin_numbers()', 'admin_person(uuid)', 'admin_log(uuid, boolean, int, int)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
