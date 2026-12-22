-- Round 392: the team's answer reaches the member. Until now "Send back to edit" put a profile back to draft
-- with a note only the team could read, so the member never learned what to change. The team now picks reasons
-- (and can add a short message); the member sees them on My PremSetu and on the edit page until the profile is
-- approved. The private note for the audit log stays separate and stays private.
create table public.review_replies (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reasons text[] not null default '{}'
    check (reasons <@ array['photo_face', 'photo_alone', 'contact', 'about', 'name', 'details']::text[] and cardinality(reasons) <= 6),
  message text check (char_length(message) between 1 and 300),
  at timestamptz not null default now()
);
alter table public.review_replies enable row level security;
create policy review_replies_owner_or_admin_read on public.review_replies
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke all on public.review_replies from public, anon;
revoke insert, update, delete, truncate on public.review_replies from authenticated;
grant select on public.review_replies to authenticated;

-- The team's decision on a profile, with the answer for the member. Says what to tell them: 'live' (first time),
-- 'changes_live' (an edit of a live profile), 'sent_back', or nothing (no change, or hidden).
create or replace function public.admin_review(
  p_id uuid, p_status public.profile_status, p_note text default null, p_reasons text[] default '{}', p_message text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare
  was public.profile_status;
  edited boolean;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'draft', 'hidden') then
    raise exception 'not a decision' using errcode = '22023';
  end if;
  select status, review_changes is not null into was, edited from public.profiles where id = p_id for update;
  if not found then return null; end if;
  perform public.admin_set_profile_status(p_id, p_status,
    coalesce(p_note, case when p_status = 'draft' then nullif(array_to_string(p_reasons, ', '), '') end));
  if p_status = 'draft' then
    insert into public.review_replies (user_id, reasons, message)
    values (p_id, coalesce(p_reasons, '{}'), nullif(btrim(p_message), ''))
    on conflict (user_id) do update set reasons = excluded.reasons, message = excluded.message, at = now();
    return case when was <> 'draft' then 'sent_back' end;
  end if;
  delete from public.review_replies where user_id = p_id;
  if p_status = 'approved' and was <> 'approved' then
    return case when edited then 'changes_live' else 'live' end;
  end if;
  return null;
end $$;
revoke all on function public.admin_review(uuid, public.profile_status, text, text[], text) from public, anon;
grant execute on function public.admin_review(uuid, public.profile_status, text, text[], text) to authenticated;
