-- Client accounts see only their own client and matters, and cannot read intakes.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(8);

INSERT INTO auth.users (id, email) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'access-staff@example.com'),
  ('c1000000-0000-0000-0000-000000000002', 'access-client@example.com');

INSERT INTO public.firms (id, name, state)
VALUES ('c2000000-0000-0000-0000-000000000001', 'Access Firm', 'FL');

INSERT INTO public.clients (id, firm_id, full_name, email) VALUES
  ('c3000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', 'Own Client', 'own@example.com'),
  ('c3000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-000000000001', 'Other Client', 'other@example.com');

INSERT INTO public.profiles (id, email, firm_id, role, client_id) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'access-staff@example.com', 'c2000000-0000-0000-0000-000000000001', 'lawyer', NULL),
  ('c1000000-0000-0000-0000-000000000002', 'access-client@example.com', 'c2000000-0000-0000-0000-000000000001', 'client', 'c3000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO UPDATE SET firm_id = EXCLUDED.firm_id, role = EXCLUDED.role, client_id = EXCLUDED.client_id;

INSERT INTO public.matters (id, firm_id, client_id, matter_type, status) VALUES
  ('c4000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000001', 'real_estate_purchase', 'open'),
  ('c4000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000002', 'real_estate_sale', 'open');

INSERT INTO public.matter_file_details (matter_id, firm_id, special_notes)
VALUES ('c4000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', 'Internal only');

INSERT INTO public.leads (firm_id, client_email, matter_type, status)
VALUES ('c2000000-0000-0000-0000-000000000001', 'lead@example.com', 'real_estate_purchase', 'submitted');

SET LOCAL ROLE authenticated;

SELECT set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000002', true);
SELECT set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

SELECT results_eq(
  $$ SELECT id FROM public.clients ORDER BY full_name $$,
  $$ VALUES ('c3000000-0000-0000-0000-000000000001'::uuid) $$,
  'client accounts read only their own client row'
);
SELECT results_eq(
  $$ SELECT id FROM public.matters ORDER BY matter_type $$,
  $$ VALUES ('c4000000-0000-0000-0000-000000000001'::uuid) $$,
  'client accounts read only their own matters'
);
SELECT is_empty($$ SELECT matter_id FROM public.matter_file_details $$, 'client accounts cannot read internal file details');
SELECT is_empty($$ SELECT id FROM public.leads $$, 'client accounts cannot read intakes');
SELECT is_empty(
  $$ UPDATE public.matters SET status = 'closed' WHERE id = 'c4000000-0000-0000-0000-000000000001' RETURNING id $$,
  'client accounts cannot update matters'
);

SELECT set_config('request.jwt.claim.sub', 'c1000000-0000-0000-0000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

SELECT results_eq(
  $$ SELECT count(*)::int FROM public.matters WHERE firm_id = 'c2000000-0000-0000-0000-000000000001' $$,
  $$ VALUES (2) $$,
  'staff still read every matter in their firm'
);
SELECT results_eq(
  $$ SELECT special_notes FROM public.matter_file_details WHERE matter_id = 'c4000000-0000-0000-0000-000000000001' $$,
  $$ VALUES ('Internal only'::text) $$,
  'staff can read internal file details'
);
SELECT results_eq(
  $$ SELECT count(*)::int FROM public.leads WHERE firm_id = 'c2000000-0000-0000-0000-000000000001' $$,
  $$ VALUES (1) $$,
  'staff can read firm intakes'
);

SELECT * FROM finish();

ROLLBACK;
