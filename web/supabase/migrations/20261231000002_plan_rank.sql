-- A payment for a smaller plan never takes away a bigger plan that is still running.
-- The site does not sell a smaller plan over a bigger one, but an order started earlier
-- can still be paid later, so the database keeps the bigger plan and adds the time.
create or replace function public.plan_rank(p text) returns int
language sql immutable as $$
  select case p when 'silver' then 1 when 'gold' then 2 when 'setu_sathi' then 3 else 0 end;
$$;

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
    update public.memberships
       set registered_at = coalesce(registered_at, now()),
           plan = case
                    when v_months is null then plan
                    when plan_until > now() and public.plan_rank(plan) > public.plan_rank(v_product) then plan
                    else v_product end,
           plan_until = case when v_months is null then plan_until
                             else greatest(coalesce(plan_until, now()), now()) + make_interval(months => v_months) end
     where user_id = v_user;
  end if;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (null, 'payment.completed', v_user, jsonb_build_object('order', p_order_id, 'product', v_product));
  return v_user;
end $$;
revoke all on function public.complete_payment(text) from public, anon, authenticated;
