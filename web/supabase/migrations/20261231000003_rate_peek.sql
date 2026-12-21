-- Whether a key is still under its limit, without counting a hit. Used for failed-login limits:
-- the check runs before the login, and only a failed login is counted, so many people sharing
-- one mobile network address (common in India) are not stopped by each other's good logins.
create function public.rate_peek(p_key text, p_max int, p_window interval) returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) from public.rate_hits where key = p_key and at > now() - p_window) < p_max;
$$;
revoke all on function public.rate_peek(text, int, interval) from public, anon, authenticated;
grant execute on function public.rate_peek(text, int, interval) to service_role;
