-- Profiles update policy: own-row updates are allowed, firm_id and role are not,
-- and a user cannot read or update a profile in another firm.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(5);

INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'user-a-profiles-rls@example.com',
    crypt('password', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'user-b-profiles-rls@example.com',
    crypt('password', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now()
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.firms (id, name, state)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Profiles RLS Firm A', 'FL'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Profiles RLS Firm B', 'FL')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, firm_id, role)
VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    'user-a-profiles-rls@example.com',
    'User A',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'lawyer'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'user-b-profiles-rls@example.com',
    'User B',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'lawyer'
  )
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  firm_id = EXCLUDED.firm_id,
  role = EXCLUDED.role;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

SELECT throws_ok(
  $$
    UPDATE public.profiles
    SET firm_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
    WHERE id = '11111111-1111-1111-1111-111111111111'
  $$,
  '42501',
  'new row violates row-level security policy for table "profiles"',
  'user A cannot change their own firm_id'
);

SELECT throws_ok(
  $$
    UPDATE public.profiles
    SET role = 'client'
    WHERE id = '11111111-1111-1111-1111-111111111111'
  $$,
  '42501',
  'new row violates row-level security policy for table "profiles"',
  'user A cannot change their own role'
);

SELECT is_empty(
  $$
    SELECT id
    FROM public.profiles
    WHERE id = '22222222-2222-2222-2222-222222222222'
  $$,
  'user A cannot read a profile in user B''s firm'
);

SELECT is_empty(
  $$
    UPDATE public.profiles
    SET full_name = 'Hacked'
    WHERE id = '22222222-2222-2222-2222-222222222222'
    RETURNING id
  $$,
  'user A cannot update a profile in user B''s firm'
);

SELECT results_eq(
  $$
    UPDATE public.profiles
    SET full_name = 'Ada Lovelace'
    WHERE id = '11111111-1111-1111-1111-111111111111'
    RETURNING full_name
  $$,
  $$ VALUES ('Ada Lovelace'::text) $$,
  'user A can update an allowed field on their own profile'
);

SELECT * FROM finish();

ROLLBACK;
