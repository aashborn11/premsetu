-- Round 307 made is_member() private, but members could still read the is_member, member_since,
-- consent_at and created_at columns of every live profile through the API: who pays, since when,
-- and when they joined. These columns are now readable only through profile_meta(), which answers
-- for yourself, the server and the team (the same rule as round 307).

create or replace function public.profile_meta(pid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('is_member', p.is_member, 'member_since', p.member_since,
                            'consent_at', p.consent_at, 'created_at', p.created_at)
    from public.profiles p where p.id = pid and public.may_ask_about(pid);
$$;
revoke all on function public.profile_meta(uuid) from public;
grant execute on function public.profile_meta(uuid) to authenticated, service_role;

revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, gender, seeking, religion, community, mother_tongue, city, state, education, profession,
              annual_income_lakh, height_cm, marital_status, diet, family_type, manglik, about, photo_path, status,
              updated_at, managed_by, photo_visibility, prompts, ref)
  on public.profiles to authenticated;
