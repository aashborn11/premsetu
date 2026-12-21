-- The privacy policy says nobody else sees your date of birth; members see your age. But the members'
-- rule on profiles returns whole rows, so through Supabase's API a member could read the exact birth
-- date of every live profile. Now the date_of_birth column is not readable by members at all; age comes
-- from age_of(), and the exact date from dob_of() only for yourself (and the team).

create or replace function public.age_of(pid uuid) returns int
language sql stable security definer set search_path = public as $$
  select date_part('year', age(p.date_of_birth))::int
    from public.profiles p
   where p.id = pid
     and (p.status = 'approved' or p.id = auth.uid() or public.may_ask_about(pid));
$$;

create or replace function public.dob_of(pid uuid) returns date
language sql stable security definer set search_path = public as $$
  select p.date_of_birth from public.profiles p where p.id = pid and public.may_ask_about(pid);
$$;

revoke all on function public.age_of(uuid) from public;
revoke all on function public.dob_of(uuid) from public;
grant execute on function public.age_of(uuid) to anon, authenticated, service_role;
grant execute on function public.dob_of(uuid) to authenticated, service_role;

-- Every column but date_of_birth. (Writing it, on sign-up and in the editor, is unchanged.)
revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, gender, seeking, religion, community, mother_tongue, city, state, education, profession,
              annual_income_lakh, height_cm, marital_status, diet, family_type, manglik, about, photo_path, status,
              is_member, member_since, consent_at, created_at, updated_at, managed_by, photo_visibility, prompts, ref)
  on public.profiles to authenticated;
