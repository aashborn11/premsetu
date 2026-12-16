-- Round 7: slow down password guessing.
-- After 5 wrong passwords for one email in 15 minutes, logins for that email are
-- refused (without checking the password) until the window passes. Keyed by a
-- SHA-256 of the email, so the table holds no email addresses.

create table public.login_failures (
  id bigint generated always as identity primary key,
  key text not null check (length(key) = 64),
  at timestamptz not null default now()
);
create index login_failures_key_at on public.login_failures (key, at);
alter table public.login_failures enable row level security;
-- No policies: only the server (service_role, through the functions below) touches it.
revoke all on public.login_failures from anon, authenticated;

create function public.login_allowed(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select count(*) < 5 from public.login_failures
  where key = p_key and at > now() - interval '15 minutes'
$$;

create function public.note_login(p_key text, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_ok then
    delete from public.login_failures where key = p_key;
  else
    insert into public.login_failures (key) values (p_key);
  end if;
  delete from public.login_failures where at < now() - interval '1 day';
end $$;

revoke all on function public.login_allowed(text) from public, anon, authenticated;
revoke all on function public.note_login(text, boolean) from public, anon, authenticated;
grant execute on function public.login_allowed(text) to service_role;
grant execute on function public.note_login(text, boolean) to service_role;
