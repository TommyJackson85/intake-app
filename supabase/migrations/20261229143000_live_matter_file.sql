-- Live matter file fields, notes, tasks, and archive.
-- Firm-scoped RLS matches the existing matters policies.

ALTER TABLE public.matters
  ADD COLUMN IF NOT EXISTS property_county text,
  ADD COLUMN IF NOT EXISTS property_type text,
  ADD COLUMN IF NOT EXISTS transaction_type text,
  ADD COLUMN IF NOT EXISTS purchase_price numeric,
  ADD COLUMN IF NOT EXISTS financing_type text,
  ADD COLUMN IF NOT EXISTS lender_name text,
  ADD COLUMN IF NOT EXISTS lender_email text,
  ADD COLUMN IF NOT EXISTS loan_number text,
  ADD COLUMN IF NOT EXISTS buyer_name text,
  ADD COLUMN IF NOT EXISTS buyer_email text,
  ADD COLUMN IF NOT EXISTS buyer_phone text,
  ADD COLUMN IF NOT EXISTS seller_name text,
  ADD COLUMN IF NOT EXISTS seller_email text,
  ADD COLUMN IF NOT EXISTS seller_phone text,
  ADD COLUMN IF NOT EXISTS buyer_agent text,
  ADD COLUMN IF NOT EXISTS listing_agent text,
  ADD COLUMN IF NOT EXISTS assigned_attorney text,
  ADD COLUMN IF NOT EXISTS assigned_paralegal text,
  ADD COLUMN IF NOT EXISTS contract_date date,
  ADD COLUMN IF NOT EXISTS inspection_deadline date,
  ADD COLUMN IF NOT EXISTS financing_deadline date,
  ADD COLUMN IF NOT EXISTS title_commitment_deadline date,
  ADD COLUMN IF NOT EXISTS possession_date date,
  ADD COLUMN IF NOT EXISTS hoa_flag boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS referral_source text,
  ADD COLUMN IF NOT EXISTS special_notes text,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz;

CREATE TABLE IF NOT EXISTS public.matter_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  matter_id uuid NOT NULL REFERENCES public.matters(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.matter_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  matter_id uuid NOT NULL REFERENCES public.matters(id) ON DELETE CASCADE,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'not_started',
  created_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT matter_tasks_status_check CHECK (status IN ('not_started', 'in_progress', 'completed'))
);

CREATE INDEX IF NOT EXISTS matter_notes_matter_id_idx ON public.matter_notes (matter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matter_tasks_matter_id_idx ON public.matter_tasks (matter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS matters_firm_archived_idx ON public.matters (firm_id, archived_at);

ALTER TABLE public.matter_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matter_tasks ENABLE ROW LEVEL SECURITY;

-- Notes and tasks are internal: client-role profiles are excluded, and the parent
-- matter must belong to the same firm as the row.
DROP POLICY IF EXISTS "Staff can read matter notes for own firm" ON public.matter_notes;
CREATE POLICY "Staff can read matter notes for own firm"
  ON public.matter_notes FOR SELECT TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid()
        AND firm_id IS NOT NULL
        AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_notes.matter_id AND m.firm_id = matter_notes.firm_id
    )
  );

DROP POLICY IF EXISTS "Staff can insert matter notes for own firm" ON public.matter_notes;
CREATE POLICY "Staff can insert matter notes for own firm"
  ON public.matter_notes FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid()
        AND firm_id IS NOT NULL
        AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_notes.matter_id AND m.firm_id = matter_notes.firm_id
    )
  );

DROP POLICY IF EXISTS "Staff can read matter tasks for own firm" ON public.matter_tasks;
CREATE POLICY "Staff can read matter tasks for own firm"
  ON public.matter_tasks FOR SELECT TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid()
        AND firm_id IS NOT NULL
        AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_tasks.matter_id AND m.firm_id = matter_tasks.firm_id
    )
  );

DROP POLICY IF EXISTS "Staff can insert matter tasks for own firm" ON public.matter_tasks;
CREATE POLICY "Staff can insert matter tasks for own firm"
  ON public.matter_tasks FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid()
        AND firm_id IS NOT NULL
        AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_tasks.matter_id AND m.firm_id = matter_tasks.firm_id
    )
  );

DROP POLICY IF EXISTS "Staff can update matter tasks for own firm" ON public.matter_tasks;
CREATE POLICY "Staff can update matter tasks for own firm"
  ON public.matter_tasks FOR UPDATE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid()
        AND firm_id IS NOT NULL
        AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_tasks.matter_id AND m.firm_id = matter_tasks.firm_id
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid()
        AND firm_id IS NOT NULL
        AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_tasks.matter_id AND m.firm_id = matter_tasks.firm_id
    )
  );
