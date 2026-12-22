-- Round 365: sending, taking back and sending again could repeat without end. Taking an interest back deleted
-- the row, so it no longer counted towards the daily limit, and every new send emailed the other person again.
-- Now every send is logged (server only) and the daily limit counts the log; a send to someone you already sent
-- to in the last 7 days is not emailed again.
create table if not exists public.interest_sends (
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists interest_sends_from_at on public.interest_sends (from_id, at);
alter table public.interest_sends enable row level security;
revoke all on public.interest_sends from public, anon, authenticated;

create or replace function public.log_interest_send() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.interest_sends (from_id, to_id) values (new.from_id, new.to_id);
  delete from public.interest_sends where from_id = new.from_id and at < now() - interval '7 days';
  return new;
end $$;
revoke all on function public.log_interest_send() from public, anon, authenticated;

drop trigger if exists interests_log_send on public.interests;
create trigger interests_log_send after insert on public.interests for each row execute function public.log_interest_send();

-- Same answer rules as before (round 309): only about yourself, or for the server and the team.
create or replace function public.interests_sent_today(uid uuid default auth.uid()) returns int
language sql stable security definer set search_path = public as $$
  select case when public.may_ask_about(uid)
              then (select count(*)::int from public.interest_sends where from_id = uid and at > now() - interval '1 day')
              else 0 end;
$$;

-- True when you had already sent interest to this person in the last 7 days before this send.
create or replace function public.interest_resent(p_to uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) from public.interest_sends where from_id = auth.uid() and to_id = p_to and at > now() - interval '7 days') > 1;
$$;
revoke all on function public.interest_resent(uuid) from public, anon;
grant execute on function public.interest_resent(uuid) to authenticated, service_role;
