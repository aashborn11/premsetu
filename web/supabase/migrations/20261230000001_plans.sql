-- Registration fee and three plans (Dec 21).
--  * Registration (one fee) lets a profile go live for review.
--  * Plans: silver (3 months), gold (6 months), setu_sathi (12 months, with a personal helper).
--    A plan makes you a member until plan_until. Members from before plans existed keep membership (no row here).
-- Prices live in the app (env), never in the browser; this file only records what was paid and grants it.

create table public.memberships (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  registered_at timestamptz,
  plan text check (plan in ('silver', 'gold', 'setu_sathi')),
  plan_until timestamptz,
  check ((plan is null) = (plan_until is null))
);
alter table public.memberships enable row level security;
create policy memberships_owner_read on public.memberships
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke insert, update, delete on public.memberships from anon, authenticated;
revoke all on public.memberships from anon;

-- Everyone already here counts as registered (they joined before the fee).
insert into public.memberships (user_id, registered_at)
select id, now() from public.profiles
on conflict (user_id) do nothing;

-- What each payment was for. Old rows were the one-time membership.
alter table public.payments
  add column product text not null default 'member'
  constraint payments_product_ok check (product in ('member', 'registration', 'silver', 'gold', 'setu_sathi'));

-- Member = paid, and the plan (if any) has not run out.
create or replace function public.is_member(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select p.is_member and (m.plan_until is null or m.plan_until > now())
      from public.profiles p left join public.memberships m on m.user_id = p.id
     where p.id = uid), false);
$$;

create or replace function public.is_registered(uid uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships where user_id = uid and registered_at is not null);
$$;

-- An owner cannot send a draft or hidden profile for review before the registration fee is paid.
-- (Runs after profiles_guard: triggers fire in name order.)
create or replace function public.profiles_registration_gate() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.status = 'pending_review' and old.status in ('draft', 'hidden')
     and not public.is_registered(new.id) then
    new.status := old.status;
  end if;
  return new;
end $$;
create trigger profiles_registration_gate before update on public.profiles
  for each row execute function public.profiles_registration_gate();

-- Grants what a verified payment bought. Safe to call twice (only the first call finds an unpaid order).
create or replace function public.complete_payment(p_order_id text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
  v_product text;
  v_months int;
begin
  update public.payments
     set status = 'paid', paid_at = now()
   where provider_order_id = p_order_id and status <> 'paid'
   returning user_id, product into v_user, v_product;
  if v_user is null then
    return null; -- unknown order, or already paid (webhooks repeat)
  end if;
  insert into public.memberships (user_id) values (v_user) on conflict (user_id) do nothing;
  if v_product = 'registration' then
    update public.memberships set registered_at = coalesce(registered_at, now()) where user_id = v_user;
  else
    v_months := case v_product when 'silver' then 3 when 'gold' then 6 when 'setu_sathi' then 12 else null end;
    update public.profiles
       set is_member = true, member_since = coalesce(member_since, now())
     where id = v_user;
    -- A plan also covers registration. Buying again adds the time to what is left.
    update public.memberships
       set registered_at = coalesce(registered_at, now()),
           plan = coalesce(case when v_months is null then plan else v_product end, plan),
           plan_until = case when v_months is null then plan_until
                             else greatest(coalesce(plan_until, now()), now()) + make_interval(months => v_months) end
     where user_id = v_user;
  end if;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (null, 'payment.completed', v_user, jsonb_build_object('order', p_order_id, 'product', v_product));
  return v_user;
end $$;
revoke all on function public.complete_payment(text) from public, anon, authenticated;

-- Interest a day: 20, or 40 on Gold and Setu Sathi.
create or replace function public.interest_limit(uid uuid default auth.uid()) returns int
language sql stable security definer set search_path = public as $$
  select case when exists (
    select 1 from public.memberships
     where user_id = uid and plan in ('gold', 'setu_sathi') and plan_until > now()) then 40 else 20 end;
$$;

drop policy interests_member_send on public.interests;
create policy interests_member_send on public.interests
  for insert to authenticated
  with check (
    from_id = auth.uid()
    and status = 'pending'
    and public.is_member()
    and public.interests_sent_today() < public.interest_limit()
    and not public.is_blocked(auth.uid(), to_id)
    and exists (
      select 1 from public.profiles me, public.profiles them
       where me.id = auth.uid() and them.id = to_id
         and them.status = 'approved' and them.gender = me.seeking
    )
  );

-- Gold and Setu Sathi profiles come first in lists (with a small "Featured" mark). Public on purpose.
create or replace function public.is_featured(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships
                  where user_id = uid and plan in ('gold', 'setu_sathi') and plan_until > now());
$$;
grant execute on function public.is_featured(uuid) to anon, authenticated;
