-- Demo site only: lib/demo-db.ts runs this after seed.sql when DATABASE_URL=pglite.
-- Not used by local mode, the tests or Supabase. It gives the one-tap sample accounts an interest
-- waiting for their answer, so visitors see the Accept / Not now moment, the heart of the app.
-- Senders are members (only members can send interest), and the notes follow the same rules as real ones.
update public.profiles set is_member = true, member_since = now() - interval '9 days'
  where id in ('00000000-0000-4000-8000-000000002004', '00000000-0000-4000-8000-000000001005', '00000000-0000-4000-8000-000000002005');
-- (Not Priya or Karan: the e2e suite pays for membership as them, so they must start as non-members.)

-- Phone numbers for the senders (every real account has one from sign-up), so accepting shows Call / WhatsApp.
insert into public.profile_contacts (id, phone) values
  ('00000000-0000-4000-8000-000000002004', '+910000000014'),
  ('00000000-0000-4000-8000-000000001005', '+910000000005'),
  ('00000000-0000-4000-8000-000000002005', '+910000000015')
on conflict (id) do nothing;

insert into public.interests (from_id, to_id, status, note, created_at) values
  -- Harleen → Rohan
  ('00000000-0000-4000-8000-000000002004', '00000000-0000-4000-8000-000000001001', 'pending',
   'Namaste Rohan, my parents and I liked how close you are to your family. We would be happy to talk.', now() - interval '5 hours'),
  -- Joseph → Aditi
  ('00000000-0000-4000-8000-000000001005', '00000000-0000-4000-8000-000000002001', 'pending',
   'Hello Aditi, long family breakfasts sound perfect to me too. Would your family like to talk?', now() - interval '1 day'),
  -- Sana → Arjun (Arjun is not a member: he sees the interest and what membership adds)
  ('00000000-0000-4000-8000-000000002005', '00000000-0000-4000-8000-000000001002', 'pending',
   'Hi Arjun, I liked that you work with your father. Family business people understand family.', now() - interval '3 hours');

-- Illustrated portraits for the sample people (fictional, so never a real face). The files ship in
-- supabase/demo-photos/<id>.webp and lib/photos.ts serves them in demo mode only. They go through the
-- same photo rules as real photos: visitors and non-members see the locked card, members see them.
update public.profiles set photo_path = id::text || '/main-1.webp'
  where id::text like '00000000-0000-4000-8000-00000000%' and id <> '00000000-0000-4000-8000-0000000000a1';

-- Family details for a few sample people (fictional), so the demo shows the Family part of a profile and biodata.
update public.profiles set father_work = 'Retired bank officer', mother_work = 'Homemaker', brothers = 1, sisters = 0
 where id = '00000000-0000-4000-8000-000000002001';
update public.profiles set father_work = 'Runs a hardware shop', mother_work = 'School teacher', brothers = 0, sisters = 1
 where id = '00000000-0000-4000-8000-000000001001';
update public.profiles set father_work = 'Doctor', mother_work = 'Doctor', brothers = 0, sisters = 0
 where id = '00000000-0000-4000-8000-000000002002';

-- Their own words and family for the rest of the sample people, so no profile or card on the demo is half empty.
update public.profiles p set prompts = v.prompts::jsonb, father_work = v.father, mother_work = v.mother, brothers = v.b, sisters = v.s
  from (values
    ('00000000-0000-4000-8000-000000002003', '[{"q":"sunday","a":"Fort Kochi before the crowds, with one very strong coffee."},{"q":"looking","a":"Someone who tells me the truth and then makes me laugh about it."}]', 'Marine engineer', 'Nurse', 0, 1),
    ('00000000-0000-4000-8000-000000002004', '[{"q":"values","a":"Say what you mean. Then stay for dinner."},{"q":"family","a":"Four generations, one veranda, and everyone has an opinion."}]', 'Farmer', 'School principal', 2, 0),
    ('00000000-0000-4000-8000-000000002005', '[{"q":"laugh","a":"My father giving directions by shops that closed in 1998."},{"q":"food","a":"Biryani, obviously. I am from Hyderabad."}]', 'Civil engineer', 'Homemaker', 1, 1),
    ('00000000-0000-4000-8000-000000001003', '[{"q":"sunday","a":"A long drive with no plan and good parathas on the way."}]', 'Transport business', 'Homemaker', 1, 0),
    ('00000000-0000-4000-8000-000000001004', '[{"q":"values","a":"Being on time for the people who wait for you."}]', 'Retired teacher', 'Homemaker', 2, 1),
    ('00000000-0000-4000-8000-000000001005', '[{"q":"laugh","a":"My students explaining why the homework is late."},{"q":"looking","a":"Someone calm, who also believes in second chances."}]', 'Retired postmaster', 'Teacher', 1, 1)
  ) as v(id, prompts, father, mother, b, s)
 where p.id = v.id::uuid;

-- Meera's profile was read by the team and sent back, so the demo shows how that looks (log in as meera@premsetu.test).
insert into public.review_replies (user_id, reasons, message, at) values
  ('00000000-0000-4000-8000-000000002006', '{photo_face,about}', 'Hello Meera ji, we liked your first line. Two or three more lines about your family and work will help people know you.', now());

-- More sample people, so Browse, the filters and the suggestions look lived in. Fictional; no login of their own on the demo page.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000001007', 'vikram@premsetu.test'),
  ('00000000-0000-4000-8000-000000001008', 'sourav@premsetu.test'),
  ('00000000-0000-4000-8000-000000001009', 'harsh@premsetu.test'),
  ('00000000-0000-4000-8000-000000001010', 'tenzin@premsetu.test'),
  ('00000000-0000-4000-8000-000000001011', 'aman@premsetu.test'),
  ('00000000-0000-4000-8000-000000002007', 'ananya@premsetu.test'),
  ('00000000-0000-4000-8000-000000002008', 'lakshmi@premsetu.test'),
  ('00000000-0000-4000-8000-000000002009', 'grace@premsetu.test'),
  ('00000000-0000-4000-8000-000000002010', 'ritu@premsetu.test'),
  ('00000000-0000-4000-8000-000000002011', 'zoya@premsetu.test');
insert into public.profiles
  (id, full_name, gender, seeking, date_of_birth, religion, community, mother_tongue, city, state, education, profession,
   annual_income_lakh, height_cm, marital_status, diet, family_type, manglik, about, managed_by, prompts,
   father_work, mother_work, brothers, sisters, photo_path, status, consent_at)
values
  ('00000000-0000-4000-8000-000000001007', 'Vikram Reddy', 'male', 'female', '1993-04-22', 'Hindu', 'Reddy', 'Telugu', 'Hyderabad', 'Telangana', 'B.E', 'Civil engineer',
   17, 180, 'never_married', 'non_veg', 'joint', 'no', 'I build flyovers on weekdays and grow tomatoes on the terrace on Sundays.', 'self', '[{"q":"food","a":"My mother''s gongura pachadi. I carry a jar to every site."},{"q":"values","a":"Turning up. Everything else can be worked out."}]'::jsonb,
   'Farmer', 'Homemaker', 1, 1, '00000000-0000-4000-8000-000000001007/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000001008', 'Sourav Banerjee', 'male', 'female', '1990-09-16', 'Hindu', 'Brahmin', 'Bengali', 'Kolkata', 'West Bengal', 'MA', 'Museum curator',
   11, 174, 'never_married', 'non_veg', 'nuclear', null, 'I look after old maps for a living. Slow mornings, long books, and fish on Sundays.', 'self', '[{"q":"sunday","a":"College Street, a second-hand book I do not need, and an egg roll."}]'::jsonb,
   'Retired professor', 'Singer', 0, 1, '00000000-0000-4000-8000-000000001008/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000001009', 'Harsh Shah', 'male', 'female', '1996-06-03', 'Jain', 'Shwetambar', 'Gujarati', 'Ahmedabad', 'Gujarat', 'B.Com', 'Runs a stationery business',
   19, 172, 'never_married', 'veg', 'joint', 'no', 'Third generation in the shop, first one to put it online. Jain food at home, always.', 'parent', '[{"q":"family","a":"Eleven people, one dining table, two shifts."},{"q":"laugh","a":"My grandfather bargaining with a delivery app."}]'::jsonb,
   'Stationery business', 'Homemaker', 1, 0, '00000000-0000-4000-8000-000000001009/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000001010', 'Tenzin Norbu', 'male', 'female', '1994-12-19', 'Buddhist', null, 'Nepali', 'Gangtok', 'Sikkim', 'B.Sc', 'Runs a homestay',
   10, 169, 'never_married', 'non_veg', 'joint', null, 'I run a small homestay with my sister. Mountains outside, momos inside.', 'self', '[{"q":"looking","a":"Someone who likes guests, and also likes it when they leave."}]'::jsonb,
   'Retired army', 'Runs the homestay', 0, 2, '00000000-0000-4000-8000-000000001010/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000001011', 'Aman Tyagi', 'male', 'female', '1992-08-08', 'Hindu', 'Tyagi', 'Hindi', 'Meerut', 'Uttar Pradesh', 'M.Tech', 'College lecturer',
   12, 176, 'never_married', 'veg', 'joint', 'dont_know', 'I teach mechanics to second-years and learn patience from them.', 'sibling', '[{"q":"sunday","a":"Kho-kho with my nephews. I lose with honour."},{"q":"values","a":"Respect for elders, and for the person making the chai."}]'::jsonb,
   'Sugarcane farmer', 'Homemaker', 2, 1, '00000000-0000-4000-8000-000000001011/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000002007', 'Ananya Patel', 'female', 'male', '1997-01-25', 'Hindu', 'Patidar', 'Gujarati', 'Surat', 'Gujarat', 'B.Des', 'Textile designer',
   11, 161, 'never_married', 'veg', 'joint', 'no', 'I design prints for sarees and cannot walk past a fabric shop.', 'self', '[{"q":"food","a":"Undhiyu in January. The rest of the year I wait for January."},{"q":"looking","a":"Someone steady, who notices small things."}]'::jsonb,
   'Diamond merchant', 'Homemaker', 1, 0, '00000000-0000-4000-8000-000000002007/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000002008', 'Lakshmi Rao', 'female', 'male', '1992-11-12', 'Hindu', 'Kamma', 'Telugu', 'Vijayawada', 'Andhra Pradesh', 'M.Pharm', 'Pharmacist',
   9, 157, 'never_married', 'non_veg', 'nuclear', 'no', 'I run the pharmacy my father started. Kuchipudi on Saturdays, eleven years now.', 'parent', '[{"q":"values","a":"Kindness when nobody is watching."}]'::jsonb,
   'Pharmacist', 'Dance teacher', 0, 1, '00000000-0000-4000-8000-000000002008/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000002009', 'Grace D''Souza', 'female', 'male', '1995-04-04', 'Christian', 'Roman Catholic', 'Konkani', 'Margao', 'Goa', 'BHM', 'Pastry chef',
   10, 164, 'never_married', 'non_veg', 'nuclear', null, 'I wake up at four to bake and I am still cheerful by lunch.', 'self', '[{"q":"sunday","a":"Mass, then the beach, then somebody else cooks."},{"q":"laugh","a":"Cakes that fall. You have to laugh, then make trifle."}]'::jsonb,
   'Retired ship''s cook', 'Nurse', 1, 1, '00000000-0000-4000-8000-000000002009/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000002010', 'Ritu Chauhan', 'female', 'male', '1994-07-30', 'Hindu', 'Rajput', 'Hindi', 'Dehradun', 'Uttarakhand', 'B.Ed', 'School teacher',
   7, 163, 'divorced', 'veg', 'joint', 'dont_know', 'I teach class five. Divorced, no children, and hopeful again.', 'sibling', '[{"q":"family","a":"My brother filled in this form. He says I would have been too modest."}]'::jsonb,
   'Retired from the forest department', 'Homemaker', 1, 0, '00000000-0000-4000-8000-000000002010/main-1.webp', 'approved', now()),
  ('00000000-0000-4000-8000-000000002011', 'Zoya Ansari', 'female', 'male', '1996-02-14', 'Muslim', 'Ansari', 'Urdu', 'Delhi', 'Delhi', 'LLM', 'Human rights lawyer',
   15, 166, 'never_married', 'non_veg', 'nuclear', null, 'Courtroom voice at work, soft voice for cats. I read poetry in the metro.', 'self', '[{"q":"food","a":"Nihari at six in the morning, with cousins, before anyone is ready to talk."},{"q":"looking","a":"A good listener with opinions of his own."}]'::jsonb,
   'Bookseller', 'Teacher', 2, 0, '00000000-0000-4000-8000-000000002011/main-1.webp', 'approved', now());
insert into public.memberships (user_id, registered_at)
select id, now() from public.profiles where id::text ~ '^00000000-0000-4000-8000-00000000(100[7-9]|101[01]|200[7-9]|201[01])$'
on conflict (user_id) do update set registered_at = coalesce(public.memberships.registered_at, excluded.registered_at);
insert into public.birth_details (user_id, birth_time, birth_place) values
  ('00000000-0000-4000-8000-000000001007', '07:25', 'hyderabad'),
  ('00000000-0000-4000-8000-000000001008', '18:10', 'kolkata'),
  ('00000000-0000-4000-8000-000000001009', '05:50', 'ahmedabad'),
  ('00000000-0000-4000-8000-000000001011', '09:15', 'meerut'),
  ('00000000-0000-4000-8000-000000002007', '11:20', 'surat'),
  ('00000000-0000-4000-8000-000000002008', '06:05', 'vijayawada'),
  ('00000000-0000-4000-8000-000000002010', '13:40', 'dehradun')
on conflict (user_id) do nothing;

-- Habits and plans for the sample people (fictional). One or two leave a question open, as real people do.
update public.profiles p set smokes = v.s, drinks = v.d, moves = v.m
  from (values
    ('1001', 'no', 'no', 'maybe'), ('1003', 'no', 'sometimes', 'yes'), ('1004', 'no', 'no', 'no'), ('1005', 'no', 'no', 'maybe'),
    ('1007', 'no', 'sometimes', 'maybe'), ('1008', 'sometimes', 'sometimes', 'no'), ('1009', 'no', 'no', 'no'), ('1010', null, 'sometimes', 'no'),
    ('1011', 'no', 'no', 'yes'), ('2001', 'no', 'sometimes', 'yes'), ('2002', 'no', 'no', 'maybe'), ('2003', 'no', 'sometimes', 'yes'),
    ('2004', 'no', 'no', 'no'), ('2005', 'no', 'no', 'maybe'), ('2007', 'no', 'no', 'yes'), ('2008', 'no', 'no', null),
    ('2009', 'no', 'sometimes', 'maybe'), ('2010', 'no', 'no', 'yes'), ('2011', 'no', 'no', 'maybe')
  ) as v(n, s, d, m)
 where p.id = ('00000000-0000-4000-8000-00000000' || v.n)::uuid;

-- Rohan has asked his family about three people, so the demo shows "Ask the family" at work. The link itself is a fixed
-- one, so it opens on every copy of the demo server.
insert into public.shortlist (user_id, profile_id, created_at) values
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002010', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002007', now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002002', now() - interval '3 days');
insert into public.family_links (user_id, token) values ('00000000-0000-4000-8000-000000001001', 'demo-family-of-rohan-link');
insert into public.family_votes (user_id, person_id, voter_key, voter, answer, at) values
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002010', '00000000-0000-4000-8000-00000000f001', 'Mummy', 'yes', now() - interval '9 hours'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002007', '00000000-0000-4000-8000-00000000f001', 'Mummy', 'talk', now() - interval '9 hours'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002010', '00000000-0000-4000-8000-00000000f002', 'Didi', 'yes', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002002', '00000000-0000-4000-8000-00000000f002', 'Didi', 'yes', now() - interval '3 hours');

-- Who looked at whom, so "What's new" and the "opened" mark in Browse can be seen on the demo. Rohan's visitors, and people he opened himself.
insert into public.profile_views (viewer_id, viewed_id, last_at) values
  ('00000000-0000-4000-8000-000000002011', '00000000-0000-4000-8000-000000001001', now() - interval '2 hours'),
  ('00000000-0000-4000-8000-000000002007', '00000000-0000-4000-8000-000000001001', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000002003', '00000000-0000-4000-8000-000000001001', now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002007', now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002010', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002005', now() - interval '4 days');

-- The demo's team account is open to everyone who visits, so it may read the phone numbers of the sample people only, never of
-- someone who signed up here with their own.
create or replace function public.team_sees_contact(p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_id is not null and public.is_admin() and p_id::text like '00000000-0000-4000-8000-%';
$$;

-- People joined over the last months, not all on the day the demo started, and every sample person has a (made-up) number.
update public.profiles p set created_at = now() - v.d * interval '1 day'
  from (values ('1001', 96), ('1002', 9), ('1003', 88), ('1004', 81), ('1005', 77), ('1006', 2), ('1007', 74), ('1008', 5), ('1009', 40), ('1010', 12), ('1011', 26),
               ('2001', 95), ('2002', 90), ('2003', 84), ('2004', 70), ('2005', 66), ('2006', 4), ('2007', 61), ('2008', 33), ('2009', 6), ('2010', 21), ('2011', 3)) as v(n, d)
 where p.id = ('00000000-0000-4000-8000-00000000' || v.n)::uuid;
update public.memberships m set registered_at = p.created_at from public.profiles p where p.id = m.user_id and m.registered_at is not null;
insert into public.profile_contacts (id, phone)
select id, '+9100000' || lpad((40000 + right(id::text, 4)::int)::text, 5, '0') from public.profiles where right(id::text, 4) ~ '^[12]0[01][0-9]$'
on conflict (id) do nothing;

-- The team's side of the demo: checks ticked for most live people, a note or two, and a few months of pretend payments.
insert into public.team_checks (user_id, kind, at, by_id)
select p.id, k, p.created_at + interval '1 day', '00000000-0000-4000-8000-0000000000a1'
  from public.profiles p, unnest(array['id', 'address', 'photo', 'call']) k
 where p.status = 'approved' and right(p.id::text, 4) not in ('1008', '2009')
    or (right(p.id::text, 4) in ('1008', '2009') and k = 'id');
insert into public.team_notes (user_id, body, at, by_id) values
  ('00000000-0000-4000-8000-000000001001', 'Mother prefers a call after 6 pm.', now() - interval '6 days', '00000000-0000-4000-8000-0000000000a1'),
  ('00000000-0000-4000-8000-000000002010', 'Brother runs the profile. Would like a home visit in January.', now() - interval '2 days', '00000000-0000-4000-8000-0000000000a1');
insert into public.payments (user_id, provider, provider_order_id, amount_paise, status, created_at, paid_at, product)
select p.id, case when v.n % 3 = 0 then 'office' else 'mock' end, 'ps_' || md5('demo' || v.n), v.paise, 'paid', now() - v.d * interval '1 day', now() - v.d * interval '1 day', v.product
  from (values (1, '1007', 9900, 'registration', 74), (2, '2007', 9900, 'registration', 61), (3, '1009', 9900, 'registration', 40), (4, '2008', 9900, 'registration', 33),
               (5, '1010', 9900, 'registration', 12), (6, '2011', 9900, 'registration', 3)) as v(n, who, paise, product, d)
  join public.profiles p on right(p.id::text, 4) = v.who and p.id::text like '00000000-0000-4000-8000-%';
