-- Users cannot grant themselves access through their own profile row.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(8);

INSERT INTO auth.users (id, email) VALUES
  ('e1000000-0000-0000-0000-000000000001', 'paf-new@example.com'),
  ('e1000000-0000-0000-0000-000000000002', 'paf-client@example.com');
-- Hosted projects may create the profile by trigger; start from no row.
DELETE FROM public.profiles WHERE id = 'e1000000-0000-0000-0000-000000000001';

INSERT INTO public.firms (id, name, state) VALUES ('e2000000-0000-0000-0000-000000000001', 'PAF Firm', 'FL');
INSERT INTO public.clients (id, firm_id, full_name, email) VALUES
  ('e3000000-0000-0000-0000-000000000001', 'e2000000-0000-0000-0000-000000000001', 'Own', 'paf-own@example.com'),
  ('e3000000-0000-0000-0000-000000000002', 'e2000000-0000-0000-0000-000000000001', 'Other', 'paf-other@example.com');
INSERT INTO public.profiles (id, email, firm_id, role, client_id) VALUES
  ('e1000000-0000-0000-0000-000000000002', 'paf-client@example.com', 'e2000000-0000-0000-0000-000000000001', 'client', 'e3000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO UPDATE SET firm_id = EXCLUDED.firm_id, role = EXCLUDED.role, client_id = EXCLUDED.client_id;

SET LOCAL ROLE authenticated;

SELECT set_config('request.jwt.claim.sub', 'e1000000-0000-0000-0000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

SELECT throws_ok(
  $$ INSERT INTO public.profiles (id, email, firm_id) VALUES ('e1000000-0000-0000-0000-000000000001', 'paf-new@example.com', 'e2000000-0000-0000-0000-000000000001') $$,
  '42501', NULL, 'a new user cannot join a firm by creating their profile');
SELECT throws_ok(
  $$ INSERT INTO public.profiles (id, email, client_id) VALUES ('e1000000-0000-0000-0000-000000000001', 'paf-new@example.com', 'e3000000-0000-0000-0000-000000000001') $$,
  '42501', NULL, 'a new user cannot link themselves to a client');
SELECT throws_ok(
  $$ INSERT INTO public.profiles (id, email, is_dev_sudo) VALUES ('e1000000-0000-0000-0000-000000000001', 'paf-new@example.com', true) $$,
  '42501', NULL, 'a new user cannot grant themselves dev sudo');
SELECT lives_ok(
  $$ INSERT INTO public.profiles (id, email) VALUES ('e1000000-0000-0000-0000-000000000001', 'paf-new@example.com') $$,
  'the bare profile fallback still works');

SELECT set_config('request.jwt.claim.sub', 'e1000000-0000-0000-0000-000000000002', true);
SELECT set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

SELECT throws_ok(
  $$ UPDATE public.profiles SET client_id = 'e3000000-0000-0000-0000-000000000002' WHERE id = auth.uid() $$,
  '42501', NULL, 'a client cannot switch to another client');
SELECT throws_ok(
  $$ UPDATE public.profiles SET role = 'lawyer' WHERE id = auth.uid() $$,
  '42501', NULL, 'a client cannot become staff');
SELECT throws_ok(
  $$ UPDATE public.profiles SET is_dev_sudo = true WHERE id = auth.uid() $$,
  '42501', NULL, 'a client cannot grant themselves dev sudo');
SELECT results_eq(
  $$ UPDATE public.profiles SET terms_version = '1.0' WHERE id = auth.uid() RETURNING terms_version $$,
  $$ VALUES ('1.0'::text) $$, 'users can still accept terms');

SELECT * FROM finish();

ROLLBACK;
