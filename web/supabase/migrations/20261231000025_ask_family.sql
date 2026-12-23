-- Ask the family (Round 412): a member sends one link; family open it without an account, see the public facts of the
-- people on that member's shortlist (never a photo, surname or number) and tap yes, let's talk or no.
-- Only the server writes here, after checking the link. The member reads their own link and answers; nobody else reads anything.
create table public.family_links (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);
create table public.family_votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  person_id uuid not null references public.profiles (id) on delete cascade,
  -- One browser of one family member; the name is what they called themselves ("Mummy").
  voter_key uuid not null,
  voter text not null check (char_length(voter) between 1 and 24),
  answer text not null check (answer in ('yes', 'talk', 'no')),
  at timestamptz not null default now(),
  primary key (user_id, person_id, voter_key)
);
create index family_votes_person_idx on public.family_votes (person_id);
alter table public.family_links enable row level security;
alter table public.family_votes enable row level security;

create policy family_links_owner_read on public.family_links for select to authenticated using (user_id = auth.uid());
create policy family_votes_owner_read on public.family_votes for select to authenticated using (user_id = auth.uid());

revoke all on public.family_links, public.family_votes from public, anon, authenticated;
grant select on public.family_links, public.family_votes to authenticated;
grant select, insert, update, delete on public.family_links, public.family_votes to service_role;
