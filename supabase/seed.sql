-- Demo data for one estate, used to test milestone 1 (login + roles).
-- Everyone below uses the password: GuarduDemo#1
-- Safe to re-run: every insert is guarded with "on conflict do nothing".

-- 1. Estate
insert into public.estates (id, name)
values ('11111111-1111-1111-1111-111111111111', 'Borrowdale Brooke Estate')
on conflict (id) do nothing;

-- 2. Houses
insert into public.houses (id, estate_id, label) values
  ('21111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '1 Acacia Close'),
  ('22222222-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '2 Jacaranda Ave'),
  ('23333333-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '3 Msasa Drive'),
  ('24444444-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '4 Flamboyant Rd'),
  ('25555555-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', '5 Baobab Lane')
on conflict (id) do nothing;

-- 3. People. Each row below creates a real login (auth.users + auth.identities)
-- plus the matching profile row that gives them a role, estate and house.
do $$
declare
  demo_password text := 'GuarduDemo#1';
  people jsonb := '[
    {"id": "31111111-1111-1111-1111-111111111111", "email": "manager@borrowdalebrooke.test", "full_name": "Tendai Moyo", "role": "manager", "phone": "+263771000001", "house_id": null},
    {"id": "32222222-1111-1111-1111-111111111111", "email": "guard1@borrowdalebrooke.test", "full_name": "Farai Chikafu", "role": "guard", "phone": "+263771000002", "house_id": null},
    {"id": "33333333-1111-1111-1111-111111111111", "email": "guard2@borrowdalebrooke.test", "full_name": "Blessing Ncube", "role": "guard", "phone": "+263771000003", "house_id": null},
    {"id": "34444444-1111-1111-1111-111111111111", "email": "resident1@borrowdalebrooke.test", "full_name": "Rutendo Gumbo", "role": "resident", "phone": "+263771000004", "house_id": "21111111-1111-1111-1111-111111111111"},
    {"id": "35555555-1111-1111-1111-111111111111", "email": "resident2@borrowdalebrooke.test", "full_name": "Tapiwa Moyo", "role": "resident", "phone": "+263771000005", "house_id": "22222222-1111-1111-1111-111111111111"},
    {"id": "36666666-1111-1111-1111-111111111111", "email": "resident3@borrowdalebrooke.test", "full_name": "Chiedza Sibanda", "role": "resident", "phone": "+263771000006", "house_id": "23333333-1111-1111-1111-111111111111"}
  ]'::jsonb;
  person jsonb;
begin
  for person in select * from jsonb_array_elements(people)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, is_super_admin,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      created_at, updated_at
    )
    values (
      '00000000-0000-0000-0000-000000000000',
      (person->>'id')::uuid,
      'authenticated',
      'authenticated',
      person->>'email',
      extensions.crypt(demo_password, extensions.gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      false,
      '', '', '', '',
      now(), now()
    )
    on conflict (id) do nothing;

    insert into auth.identities (
      provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    )
    values (
      person->>'id',
      (person->>'id')::uuid,
      jsonb_build_object('sub', person->>'id', 'email', person->>'email'),
      'email',
      now(), now(), now()
    )
    on conflict (provider, provider_id) do nothing;

    insert into public.profiles (id, estate_id, house_id, role, full_name, phone, email)
    values (
      (person->>'id')::uuid,
      '11111111-1111-1111-1111-111111111111',
      (person->>'house_id')::uuid,
      person->>'role',
      person->>'full_name',
      person->>'phone',
      person->>'email'
    )
    on conflict (id) do nothing;
  end loop;
end $$;

-- 4. A second, unrelated estate used only to prove estate isolation in tests
-- (see tests/rls.test.ts). Nobody from Borrowdale Brooke should ever see this.
insert into public.estates (id, name)
values ('99999999-1111-1111-1111-111111111111', 'Isolation Test Estate')
on conflict (id) do nothing;

do $$
declare
  demo_password text := 'GuarduDemo#1';
  outsider_id uuid := '98888888-1111-1111-1111-111111111111';
  outsider_email text := 'outsider@isolation-test.test';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, is_super_admin,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    created_at, updated_at
  )
  values (
    '00000000-0000-0000-0000-000000000000',
    outsider_id, 'authenticated', 'authenticated', outsider_email,
    extensions.crypt(demo_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, false,
    '', '', '', '', now(), now()
  )
  on conflict (id) do nothing;

  insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  )
  values (
    outsider_id::text, outsider_id,
    jsonb_build_object('sub', outsider_id::text, 'email', outsider_email),
    'email', now(), now(), now()
  )
  on conflict (provider, provider_id) do nothing;

  insert into public.profiles (id, estate_id, house_id, role, full_name, phone, email)
  values (outsider_id, '99999999-1111-1111-1111-111111111111', null, 'manager', 'Outsider Manager', '+263770000000', outsider_email)
  on conflict (id) do nothing;
end $$;
