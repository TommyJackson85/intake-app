-- Intake token expiry. Existing tokens expire 14 days after they were created.

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS expires_at timestamptz NULL;

UPDATE public.leads
SET expires_at = portal_token_created_at + interval '14 days'
WHERE expires_at IS NULL
  AND portal_token_created_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_leads_expires_at ON public.leads (expires_at);
