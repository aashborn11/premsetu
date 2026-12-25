-- PremSetu v2 — local/demo seed. Fictional people only; never real data.
-- Fixed ids so tests and the demo mode can refer to them.
--   1xxx = men, 2xxx = women. 0000…a1 = admin.
-- Every seeded login uses the password  PremSetu@123  (demo/local only).

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'admin@premsetu.test'),
  ('00000000-0000-4000-8000-000000001001', 'rohan@premsetu.test'),
  ('00000000-0000-4000-8000-000000001002', 'arjun@premsetu.test'),
  ('00000000-0000-4000-8000-000000001003', 'karan@premsetu.test'),
  ('00000000-0000-4000-8000-000000001004', 'imran@premsetu.test'),
  ('00000000-0000-4000-8000-000000001005', 'joseph@premsetu.test'),
  ('00000000-0000-4000-8000-000000001006', 'aniket@premsetu.test'),
  ('00000000-0000-4000-8000-000000002001', 'aditi@premsetu.test'),
  ('00000000-0000-4000-8000-000000002002', 'sneha@premsetu.test'),
  ('00000000-0000-4000-8000-000000002003', 'priya@premsetu.test'),
  ('00000000-0000-4000-8000-000000002004', 'harleen@premsetu.test'),
  ('00000000-0000-4000-8000-000000002005', 'sana@premsetu.test'),
  ('00000000-0000-4000-8000-000000002006', 'meera@premsetu.test');

insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000a1');

insert into public.profiles
  (id, full_name, gender, seeking, date_of_birth, religion, community, mother_tongue, city, state,
   education, profession, annual_income_lakh, height_cm, marital_status, diet, family_type, manglik,
   about, status, is_member, member_since, consent_at)
values
  ('00000000-0000-4000-8000-000000001001', 'Rohan Mehta', 'male', 'female', '1994-05-10', 'Hindu', 'Gujarati', 'Gujarati', 'Pune', 'Maharashtra',
   'B.Tech', 'Software engineer', 18, 178, 'never_married', 'veg', 'nuclear', 'no',
   'Calm, close to my parents and younger sister. Weekends are for cricket and cooking.', 'approved', true, now() - interval '20 days', now()),
  ('00000000-0000-4000-8000-000000001002', 'Arjun Verma', 'male', 'female', '1993-11-02', 'Hindu', 'Rajput', 'Hindi', 'Jaipur', 'Rajasthan',
   'M.Com', 'Runs a family business', 20, 175, 'never_married', 'non_veg', 'joint', 'dont_know',
   'I run our textile shop with my father. Simple life, big family, lots of festivals.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000001003', 'Karan Singh', 'male', 'female', '1992-01-14', 'Sikh', 'Khatri', 'Punjabi', 'Delhi', 'Delhi',
   'BBA', 'Operations lead', 16, 183, 'never_married', 'non_veg', 'nuclear', null,
   'Practical and easy-going. Looking for someone kind who likes to travel.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000001004', 'Imran Qureshi', 'male', 'female', '1995-08-21', 'Muslim', 'Qureshi', 'Urdu', 'Lucknow', 'Uttar Pradesh',
   'MBBS', 'Doctor', 14, 172, 'never_married', 'non_veg', 'joint', null,
   'Resident doctor at a city hospital. Family is everything to me.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000001005', 'Joseph Mathew', 'male', 'female', '1991-03-30', 'Christian', 'Syrian Christian', 'Malayalam', 'Kochi', 'Kerala',
   'M.Sc', 'Teacher', 9, 170, 'divorced', 'non_veg', 'nuclear', null,
   'I teach physics at a higher secondary school. Divorced, no children.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000001006', 'Aniket Jain', 'male', 'female', '1996-12-05', 'Jain', 'Oswal', 'Marathi', 'Nagpur', 'Maharashtra',
   'CA', 'Chartered accountant', 15, 174, 'never_married', 'veg', 'joint', 'no',
   'CA at a mid-size firm. Strictly vegetarian, love trekking.', 'pending_review', false, null, now()),
  ('00000000-0000-4000-8000-000000002001', 'Aditi Sharma', 'female', 'male', '1996-03-18', 'Hindu', 'Brahmin', 'Hindi', 'Bengaluru', 'Karnataka',
   'MBA', 'Product manager', 22, 165, 'never_married', 'veg', 'nuclear', 'no',
   'Product manager who still calls her mother every evening. Likes long walks and old songs.', 'approved', true, now() - interval '10 days', now()),
  ('00000000-0000-4000-8000-000000002002', 'Sneha Iyer', 'female', 'male', '1995-09-27', 'Hindu', 'Iyer', 'Tamil', 'Chennai', 'Tamil Nadu',
   'M.Sc', 'Data analyst', 14, 162, 'never_married', 'veg', 'joint', 'no',
   'Carnatic music on weekends, spreadsheets on weekdays.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000002003', 'Priya Nair', 'female', 'male', '1997-07-08', 'Hindu', 'Nair', 'Malayalam', 'Kochi', 'Kerala',
   'BDS', 'Dentist', 12, 160, 'never_married', 'non_veg', 'nuclear', null,
   'Dentist with my own small clinic. Optimistic, loves the sea.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000002004', 'Harleen Kaur', 'female', 'male', '1994-02-11', 'Sikh', 'Jat Sikh', 'Punjabi', 'Chandigarh', 'Chandigarh',
   'LLB', 'Lawyer', 13, 168, 'never_married', 'non_veg', 'joint', null,
   'Practising lawyer at the district court. Straightforward and warm.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000002005', 'Sana Khan', 'female', 'male', '1998-06-02', 'Muslim', 'Pathan', 'Urdu', 'Hyderabad', 'Telangana',
   'B.Arch', 'Architect', 10, 163, 'never_married', 'non_veg', 'nuclear', null,
   'Architect who sketches everything. Looking for a respectful, curious partner.', 'approved', false, null, now()),
  ('00000000-0000-4000-8000-000000002006', 'Meera Das', 'female', 'male', '1993-10-19', 'Hindu', 'Kayastha', 'Bengali', 'Kolkata', 'West Bengal',
   'MA', 'Journalist', 8, 158, 'widowed', 'non_veg', 'nuclear', null,
   'Journalist. Lost my husband three years ago and ready to begin again.', 'draft', false, null, now());

-- No Indian number starts with 0, so a sample number can never ring a real person's phone.
insert into public.profile_contacts (id, phone) values
  ('00000000-0000-4000-8000-000000001001', '+910000000001'),
  ('00000000-0000-4000-8000-000000001002', '+910000000002'),
  ('00000000-0000-4000-8000-000000001003', '+910000000003'),
  ('00000000-0000-4000-8000-000000002001', '+910000000011'),
  ('00000000-0000-4000-8000-000000002002', '+910000000012');

-- Rohan and Aditi (both members) are a mutual match; Arjun has sent Sneha interest.
insert into public.interests (from_id, to_id, status, responded_at) values
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000002001', 'accepted', now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000001002', '00000000-0000-4000-8000-000000002002', 'pending', null);

-- Round 3: some profiles are made by family; Rohan and Aditi have preferences.
update public.profiles set managed_by = 'parent' where id in
  ('00000000-0000-4000-8000-000000002001', '00000000-0000-4000-8000-000000001004');
update public.profiles set managed_by = 'sibling' where id = '00000000-0000-4000-8000-000000002004';
insert into public.partner_prefs (id, age_min, age_max, religions, states) values
  ('00000000-0000-4000-8000-000000001001', 24, 32, '{}', '{}'),
  ('00000000-0000-4000-8000-000000002001', 27, 36, '{Hindu}', '{}');

-- Round 30: sample prompt answers, so the demo shows what prompts look like.
update public.profiles set prompts = '[{"q":"sunday","a":"Long breakfast with my family, a walk in the park, then a movie I have already seen five times."},{"q":"family","a":"Loud, warm and always feeding someone. My mother runs the house; my father runs the jokes."}]'::jsonb
  where id = '00000000-0000-4000-8000-000000002001';
update public.profiles set prompts = '[{"q":"food","a":"Filter coffee and my grandmother''s rasam. I will happily cook for anyone who asks."},{"q":"looking","a":"Someone kind and curious, who likes quiet evenings as much as I do."}]'::jsonb
  where id = '00000000-0000-4000-8000-000000002002';
update public.profiles set prompts = '[{"q":"values","a":"Honesty, patience, and keeping promises, small or big."},{"q":"laugh","a":"Old Bollywood songs sung badly, especially by me."},{"q":"sunday","a":"Cricket in the morning, chai with friends, and an early night."}]'::jsonb
  where id = '00000000-0000-4000-8000-000000001001';
update public.profiles set prompts = '[{"q":"family","a":"A big joint family in Jaipur. Festivals at our house mean thirty people and one kitchen."}]'::jsonb
  where id = '00000000-0000-4000-8000-000000001002';

-- Plans (Dec 21): every sample profile has paid the registration fee.
insert into public.memberships (user_id, registered_at)
select id, now() from public.profiles
on conflict (user_id) do update set registered_at = coalesce(public.memberships.registered_at, excluded.registered_at);

-- Kundali (Dec 21): made-up birth details for the sample people whose families match kundalis.
insert into public.birth_details (user_id, birth_time, birth_place)
select id, time '06:40' + (row_number() over (order by id)) * interval '97 minutes',
       (array['jaipur','delhi','lucknow','meerut','pune','kochi','chandigarh','hyderabad','kolkata','mumbai','bengaluru','chennai'])[1 + (row_number() over (order by id))::int % 12]
  from public.profiles where religion in ('Hindu', 'Jain')
on conflict (user_id) do nothing;
