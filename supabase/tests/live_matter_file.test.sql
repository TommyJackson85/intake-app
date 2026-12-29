-- Matter notes and tasks: staff-only, and scoped to the firm that owns the matter.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(12);

SELECT has_column('public', 'matters', 'archived_at', 'matters can be archived');
SELECT has_table('public', 'matter_file_details', 'internal matter file fields are stored separately');

INSERT INTO auth.users (id, email) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'mf-staff-a@example.com'),
  ('a1000000-0000-0000-0000-000000000002', 'mf-client-a@example.com'),
  ('a1000000-0000-0000-0000-000000000003', 'mf-staff-b@example.com');

INSERT INTO public.firms (id, name, state) VALUES
  ('a2000000-0000-0000-0000-00000000000a', 'Matter File Firm A', 'FL'),
  ('a2000000-0000-0000-0000-00000000000b', 'Matter File Firm B', 'FL');

INSERT INTO public.profiles (id, email, firm_id, role) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'mf-staff-a@example.com', 'a2000000-0000-0000-0000-00000000000a', 'lawyer'),
  ('a1000000-0000-0000-0000-000000000002', 'mf-client-a@example.com', 'a2000000-0000-0000-0000-00000000000a', 'client'),
  ('a1000000-0000-0000-0000-000000000003', 'mf-staff-b@example.com', 'a2000000-0000-0000-0000-00000000000b', 'lawyer')
ON CONFLICT (id) DO UPDATE SET firm_id = EXCLUDED.firm_id, role = EXCLUDED.role;

INSERT INTO public.clients (id, firm_id, full_name, email) VALUES
  ('a3000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-00000000000a', 'Client A', 'mf-client-a@example.com');

INSERT INTO public.matters (id, firm_id, client_id, matter_type, status) VALUES
  ('a4000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-00000000000a', 'a3000000-0000-0000-0000-000000000001', 'real_estate_purchase', 'open');

SET LOCAL ROLE authenticated;

-- Staff in the owning firm
SELECT set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000001', true);
SELECT set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

SELECT lives_ok(
  $$ INSERT INTO public.matter_notes (firm_id, matter_id, body)
     VALUES ('a2000000-0000-0000-0000-00000000000a', 'a4000000-0000-0000-0000-000000000001', 'Internal note') $$,
  'staff can add a note to their own matter'
);
SELECT lives_ok(
  $$ INSERT INTO public.matter_tasks (firm_id, matter_id, title)
     VALUES ('a2000000-0000-0000-0000-00000000000a', 'a4000000-0000-0000-0000-000000000001', 'Internal task') $$,
  'staff can add a task to their own matter'
);
SELECT results_eq(
  $$ UPDATE public.matter_tasks SET status = 'completed' RETURNING status $$,
  $$ VALUES ('completed'::text) $$,
  'staff can complete their own task'
);

-- Client-role profile in the same firm
SELECT set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000002', true);
SELECT set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);

SELECT is_empty($$ SELECT id FROM public.matter_notes $$, 'client-role profiles cannot read internal notes');
SELECT is_empty($$ SELECT id FROM public.matter_tasks $$, 'client-role profiles cannot read internal tasks');
SELECT throws_ok(
  $$ INSERT INTO public.matter_notes (firm_id, matter_id, body)
     VALUES ('a2000000-0000-0000-0000-00000000000a', 'a4000000-0000-0000-0000-000000000001', 'From client') $$,
  '42501', NULL, 'client-role profiles cannot add notes'
);

-- Staff in another firm
SELECT set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000003', true);
SELECT set_config('request.jwt.claims', '{"sub":"a1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);

SELECT is_empty($$ SELECT id FROM public.matter_notes $$, 'another firm cannot read the notes');
SELECT is_empty($$ UPDATE public.matter_tasks SET status = 'not_started' RETURNING id $$, 'another firm cannot update the tasks');
SELECT throws_ok(
  $$ INSERT INTO public.matter_notes (firm_id, matter_id, body)
     VALUES ('a2000000-0000-0000-0000-00000000000b', 'a4000000-0000-0000-0000-000000000001', 'Cross-firm') $$,
  '42501', NULL, 'another firm cannot attach a note to this matter'
);
SELECT throws_ok(
  $$ INSERT INTO public.matter_tasks (firm_id, matter_id, title)
     VALUES ('a2000000-0000-0000-0000-00000000000b', 'a4000000-0000-0000-0000-000000000001', 'Cross-firm') $$,
  '42501', NULL, 'another firm cannot attach a task to this matter'
);

SELECT * FROM finish();

ROLLBACK;
