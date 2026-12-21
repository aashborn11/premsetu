-- Setu Sathi: a family can ask the team to call them back (for people who find calling during office
-- hours hard). The server adds a request only after checking the plan and a daily limit; members can
-- read their own; the team reads all and marks them done. Nobody else can see or change them.
create table public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  done_at timestamptz,
  done_by uuid
);
create index callback_requests_open_idx on public.callback_requests (created_at) where done_at is null;
alter table public.callback_requests enable row level security;

create policy callback_owner_or_admin_read on public.callback_requests
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Only the team marks a request done, through this function (logged).
create or replace function public.admin_callback_done(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.callback_requests set done_at = now(), done_by = auth.uid() where id = p_id and done_at is null;
  insert into public.audit_log (actor_id, action, target_id)
    select auth.uid(), 'callback.done', user_id from public.callback_requests where id = p_id;
end $$;
revoke all on function public.admin_callback_done(uuid) from public, anon;
grant execute on function public.admin_callback_done(uuid) to authenticated;

revoke all on public.callback_requests from public, anon;
revoke insert, update, delete, truncate on public.callback_requests from authenticated;
grant select on public.callback_requests to authenticated;
