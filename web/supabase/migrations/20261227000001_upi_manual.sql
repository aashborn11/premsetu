-- Round 18: pay by UPI directly, checked by the team.
--
-- A member pays to PremSetu's UPI ID from any UPI app and types the 12-digit bank
-- reference (UTR). The server records that claim (payments stay server-written only).
-- Nothing is granted until an admin finds the money in the bank statement and
-- confirms it here; that is logged with the admin's id, like every admin action.

alter table public.payments
  add column utr text check (utr is null or utr ~ '^[0-9]{12}$'),
  add column claimed_at timestamptz,
  add column review_note text check (review_note is null or length(review_note) <= 300);

-- One bank reference backs at most one payment. A refused claim frees it, so a
-- member whose claim was refused by mistake can send the same UTR again.
create unique index payments_utr_once on public.payments (utr)
  where utr is not null and status <> 'failed';

-- At most one UPI payment waiting for a check per person.
create unique index payments_one_open_upi on public.payments (user_id)
  where provider = 'upi' and status = 'created';

-- A UPI claim always carries its UTR.
alter table public.payments
  add constraint payments_upi_has_utr check (provider <> 'upi' or (utr is not null and claimed_at is not null));

-- Admin confirms (membership on) or refuses (with a reason the member sees) a UPI claim.
-- Returns the member's id, or null if there was no open UPI claim with that order id.
create or replace function public.admin_review_upi(p_order text, p_ok boolean, p_note text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  -- Lock the row so two admins pressing at once cannot both act on it.
  select user_id into v_user from public.payments
   where provider_order_id = p_order and provider = 'upi' and status = 'created'
   for update;
  if not found then
    return null;
  end if;
  update public.payments set review_note = nullif(left(p_note, 300), '') where provider_order_id = p_order;
  if p_ok then
    perform public.complete_payment(p_order);
  else
    update public.payments set status = 'failed' where provider_order_id = p_order;
  end if;
  insert into public.audit_log (actor_id, action, target_id, detail)
  values (auth.uid(), case when p_ok then 'payment.upi_confirmed' else 'payment.upi_refused' end, v_user,
          jsonb_build_object('order', p_order, 'note', p_note));
  return v_user;
end $$;
revoke all on function public.admin_review_upi(text, boolean, text) from public, anon;
grant execute on function public.admin_review_upi(text, boolean, text) to authenticated;
