-- General rate limits (sign-up, login by network, password-reset requests, reports, interest, payment claims, AI).
-- Keys are hashed by the app (no raw IPs or emails stored). Only the server (service_role) can touch it.
create table public.rate_hits (
  key text not null,
  at timestamptz not null default now()
);
create index rate_hits_key_at on public.rate_hits (key, at);
alter table public.rate_hits enable row level security;
revoke all on public.rate_hits from public, anon, authenticated;

-- Counts this hit and says whether it is still within p_max hits per p_window.
-- A refused hit is not counted, so waiting out the window always works.
create function public.rate_take(p_key text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_key));
  if (select count(*) from public.rate_hits where key = p_key and at > now() - p_window) >= p_max then
    return false;
  end if;
  insert into public.rate_hits (key) values (p_key);
  if random() < 0.02 then
    delete from public.rate_hits where at < now() - interval '2 days';
  end if;
  return true;
end $$;

revoke all on function public.rate_take(text, int, interval) from public, anon, authenticated;
grant execute on function public.rate_take(text, int, interval) to service_role;
