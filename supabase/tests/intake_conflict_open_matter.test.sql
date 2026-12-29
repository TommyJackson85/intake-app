-- Conflict-check columns, status check, and unique matter file ids.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(6);

INSERT INTO public.firms (id, name, state)
VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Intake Open Firm', 'FL')
ON CONFLICT (id) DO NOTHING;

SELECT has_column('public', 'leads', 'conflict_check_status', 'leads store conflict check status');
SELECT has_column('public', 'leads', 'linked_matter_id', 'leads store the opened matter');
SELECT has_column('public', 'matters', 'file_id', 'matters store a firm file id');
SELECT has_column('public', 'matters', 'source_lead_id', 'matters store the source intake');

INSERT INTO public.leads (id, firm_id, client_email, matter_type, status)
VALUES (
  'dddddddd-dddd-dddd-dddd-dddddddddddd',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'intake-open@example.com',
  'real_estate_purchase',
  'submitted'
);

SELECT throws_ok(
  $$
    UPDATE public.leads
    SET conflict_check_status = 'approved'
    WHERE id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'
  $$,
  '23514',
  NULL,
  'conflict check status rejects unknown values'
);

INSERT INTO public.clients (id, firm_id, full_name, email)
VALUES (
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'Intake Open Client',
  'intake-open@example.com'
);

INSERT INTO public.matters (id, firm_id, client_id, matter_type, status, file_id, source_lead_id)
VALUES (
  'ffffffff-ffff-ffff-ffff-ffffffffffff',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'real_estate_purchase',
  'open',
  'LI-2026-001',
  'dddddddd-dddd-dddd-dddd-dddddddddddd'
);

SELECT throws_ok(
  $$
    INSERT INTO public.matters (firm_id, client_id, matter_type, status, file_id)
    VALUES (
      'cccccccc-cccc-cccc-cccc-cccccccccccc',
      'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
      'real_estate_purchase',
      'open',
      'LI-2026-001'
    )
  $$,
  '23505',
  NULL,
  'firm file ids are unique'
);

SELECT * FROM finish();

ROLLBACK;
