-- Round 15: emails when someone sends interest or accepts yours. On by default, one switch to turn off.
-- Its own table: a setting must never send a live profile back to review.

create table public.email_prefs (
  id uuid primary key references public.profiles (id) on delete cascade default auth.uid(),
  on_interest boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.email_prefs enable row level security;
create policy email_prefs_owner_read on public.email_prefs
  for select to authenticated using (id = auth.uid());
create policy email_prefs_owner_insert on public.email_prefs
  for insert to authenticated with check (id = auth.uid());
create policy email_prefs_owner_update on public.email_prefs
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- RLS checks rows, not columns: write only what the app writes.
revoke all on public.email_prefs from anon, authenticated;
grant select on public.email_prefs to authenticated;
grant insert (id, on_interest) on public.email_prefs to authenticated;
grant update (on_interest) on public.email_prefs to authenticated;
-- The server reads it (as service_role) to decide whether to send.
grant select on public.email_prefs to service_role;
