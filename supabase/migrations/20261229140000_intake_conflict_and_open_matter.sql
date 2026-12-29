-- Intake conflict check and opening a live matter from a submitted lead.
-- Existing firm-scoped RLS on leads, clients, and matters still applies.

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS conflict_check_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS conflict_check_note text,
  ADD COLUMN IF NOT EXISTS conflict_check_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS linked_client_id uuid,
  ADD COLUMN IF NOT EXISTS linked_matter_id uuid;

ALTER TABLE public.matters
  ADD COLUMN IF NOT EXISTS file_id text,
  ADD COLUMN IF NOT EXISTS source_lead_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'leads_conflict_check_status_check'
  ) THEN
    ALTER TABLE public.leads
      ADD CONSTRAINT leads_conflict_check_status_check
      CHECK (conflict_check_status IN ('pending', 'clear', 'flagged', 'confirmed_no_conflict'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'leads_linked_client_id_fkey'
  ) THEN
    ALTER TABLE public.leads
      ADD CONSTRAINT leads_linked_client_id_fkey
      FOREIGN KEY (linked_client_id) REFERENCES public.clients(id)
      ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'leads_linked_matter_id_fkey'
  ) THEN
    ALTER TABLE public.leads
      ADD CONSTRAINT leads_linked_matter_id_fkey
      FOREIGN KEY (linked_matter_id) REFERENCES public.matters(id)
      ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'matters_source_lead_id_fkey'
  ) THEN
    ALTER TABLE public.matters
      ADD CONSTRAINT matters_source_lead_id_fkey
      FOREIGN KEY (source_lead_id) REFERENCES public.leads(id)
      ON DELETE SET NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS matters_firm_file_id_uidx
  ON public.matters (firm_id, file_id)
  WHERE file_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS matters_source_lead_id_uidx
  ON public.matters (source_lead_id)
  WHERE source_lead_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS leads_linked_matter_id_uidx
  ON public.leads (linked_matter_id)
  WHERE linked_matter_id IS NOT NULL;
