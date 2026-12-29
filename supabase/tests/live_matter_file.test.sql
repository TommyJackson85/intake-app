-- Matter file columns, notes, and tasks exist after the live matter file migration.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(4);

SELECT has_column('public', 'matters', 'archived_at', 'matters can be archived');
SELECT has_column('public', 'matters', 'buyer_name', 'matters store the buyer name');
SELECT has_table('public', 'matter_notes', 'matter notes table exists');
SELECT has_table('public', 'matter_tasks', 'matter tasks table exists');

SELECT * FROM finish();

ROLLBACK;
