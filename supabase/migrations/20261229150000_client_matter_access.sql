-- Client accounts can read only their own client row and matters.
-- Intakes, AML checks, and firm audit logs are staff-only.
-- Internal matter file fields move off matters so a client cannot select them.

CREATE TABLE IF NOT EXISTS public.matter_file_details (
  matter_id uuid PRIMARY KEY REFERENCES public.matters(id) ON DELETE CASCADE,
  firm_id uuid NOT NULL REFERENCES public.firms(id) ON DELETE CASCADE,
  property_county text,
  property_type text,
  transaction_type text,
  purchase_price numeric,
  financing_type text,
  lender_name text,
  lender_email text,
  loan_number text,
  buyer_name text,
  buyer_email text,
  buyer_phone text,
  seller_name text,
  seller_email text,
  seller_phone text,
  buyer_agent text,
  listing_agent text,
  assigned_attorney text,
  assigned_paralegal text,
  contract_date date,
  inspection_deadline date,
  financing_deadline date,
  title_commitment_deadline date,
  possession_date date,
  hoa_flag boolean NOT NULL DEFAULT false,
  referral_source text,
  special_notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.matter_file_details (
  matter_id, firm_id, property_county, property_type, transaction_type, purchase_price,
  financing_type, lender_name, lender_email, loan_number, buyer_name, buyer_email, buyer_phone,
  seller_name, seller_email, seller_phone, buyer_agent, listing_agent, assigned_attorney,
  assigned_paralegal, contract_date, inspection_deadline, financing_deadline,
  title_commitment_deadline, possession_date, hoa_flag, referral_source, special_notes
)
SELECT
  id, firm_id, property_county, property_type, transaction_type, purchase_price,
  financing_type, lender_name, lender_email, loan_number, buyer_name, buyer_email, buyer_phone,
  seller_name, seller_email, seller_phone, buyer_agent, listing_agent, assigned_attorney,
  assigned_paralegal, contract_date, inspection_deadline, financing_deadline,
  title_commitment_deadline, possession_date, COALESCE(hoa_flag, false), referral_source, special_notes
FROM public.matters
ON CONFLICT (matter_id) DO NOTHING;

ALTER TABLE public.matters
  DROP COLUMN IF EXISTS property_county,
  DROP COLUMN IF EXISTS property_type,
  DROP COLUMN IF EXISTS transaction_type,
  DROP COLUMN IF EXISTS purchase_price,
  DROP COLUMN IF EXISTS financing_type,
  DROP COLUMN IF EXISTS lender_name,
  DROP COLUMN IF EXISTS lender_email,
  DROP COLUMN IF EXISTS loan_number,
  DROP COLUMN IF EXISTS buyer_name,
  DROP COLUMN IF EXISTS buyer_email,
  DROP COLUMN IF EXISTS buyer_phone,
  DROP COLUMN IF EXISTS seller_name,
  DROP COLUMN IF EXISTS seller_email,
  DROP COLUMN IF EXISTS seller_phone,
  DROP COLUMN IF EXISTS buyer_agent,
  DROP COLUMN IF EXISTS listing_agent,
  DROP COLUMN IF EXISTS assigned_attorney,
  DROP COLUMN IF EXISTS assigned_paralegal,
  DROP COLUMN IF EXISTS contract_date,
  DROP COLUMN IF EXISTS inspection_deadline,
  DROP COLUMN IF EXISTS financing_deadline,
  DROP COLUMN IF EXISTS title_commitment_deadline,
  DROP COLUMN IF EXISTS possession_date,
  DROP COLUMN IF EXISTS hoa_flag,
  DROP COLUMN IF EXISTS referral_source,
  DROP COLUMN IF EXISTS special_notes;

ALTER TABLE public.matter_file_details ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can read matter file details for own firm" ON public.matter_file_details;
CREATE POLICY "Staff can read matter file details for own firm"
  ON public.matter_file_details FOR SELECT TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_file_details.matter_id AND m.firm_id = matter_file_details.firm_id
    )
  );

DROP POLICY IF EXISTS "Staff can insert matter file details for own firm" ON public.matter_file_details;
CREATE POLICY "Staff can insert matter file details for own firm"
  ON public.matter_file_details FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_file_details.matter_id AND m.firm_id = matter_file_details.firm_id
    )
  );

DROP POLICY IF EXISTS "Staff can update matter file details for own firm" ON public.matter_file_details;
CREATE POLICY "Staff can update matter file details for own firm"
  ON public.matter_file_details FOR UPDATE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
    AND EXISTS (
      SELECT 1 FROM public.matters m
      WHERE m.id = matter_file_details.matter_id AND m.firm_id = matter_file_details.firm_id
    )
  );

DROP POLICY IF EXISTS "Users can read clients for own firm" ON public.clients;
CREATE POLICY "Users can read clients for own firm"
  ON public.clients FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.firm_id = clients.firm_id
        AND (
          COALESCE(p.role, 'lawyer') <> 'client'
          OR p.client_id = clients.id
        )
    )
  );

DROP POLICY IF EXISTS "Users can insert clients for own firm" ON public.clients;
CREATE POLICY "Users can insert clients for own firm"
  ON public.clients FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can update clients for own firm" ON public.clients;
CREATE POLICY "Users can update clients for own firm"
  ON public.clients FOR UPDATE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can delete clients for own firm" ON public.clients;
CREATE POLICY "Users can delete clients for own firm"
  ON public.clients FOR DELETE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can read matters for own firm" ON public.matters;
CREATE POLICY "Users can read matters for own firm"
  ON public.matters FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.firm_id = matters.firm_id
        AND (
          COALESCE(p.role, 'lawyer') <> 'client'
          OR p.client_id = matters.client_id
        )
    )
  );

DROP POLICY IF EXISTS "Users can insert matters for own firm" ON public.matters;
CREATE POLICY "Users can insert matters for own firm"
  ON public.matters FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can update matters for own firm" ON public.matters;
CREATE POLICY "Users can update matters for own firm"
  ON public.matters FOR UPDATE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can delete matters for own firm" ON public.matters;
CREATE POLICY "Users can delete matters for own firm"
  ON public.matters FOR DELETE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can read leads for own firm" ON public.leads;
CREATE POLICY "Users can read leads for own firm"
  ON public.leads FOR SELECT TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can insert leads for own firm" ON public.leads;
CREATE POLICY "Users can insert leads for own firm"
  ON public.leads FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can update leads for own firm" ON public.leads;
CREATE POLICY "Users can update leads for own firm"
  ON public.leads FOR UPDATE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can delete leads for own firm" ON public.leads;
CREATE POLICY "Users can delete leads for own firm"
  ON public.leads FOR DELETE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can read aml_checks for own firm" ON public.aml_checks;
CREATE POLICY "Users can read aml_checks for own firm"
  ON public.aml_checks FOR SELECT TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can insert aml_checks for own firm" ON public.aml_checks;
CREATE POLICY "Users can insert aml_checks for own firm"
  ON public.aml_checks FOR INSERT TO authenticated
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can update aml_checks for own firm" ON public.aml_checks;
CREATE POLICY "Users can update aml_checks for own firm"
  ON public.aml_checks FOR UPDATE TO authenticated
  USING (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  )
  WITH CHECK (
    firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );

DROP POLICY IF EXISTS "Users can read audit_logs for own firm" ON public.audit_logs;
CREATE POLICY "Users can read audit_logs for own firm"
  ON public.audit_logs FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR firm_id IN (
      SELECT firm_id FROM public.profiles
      WHERE id = auth.uid() AND firm_id IS NOT NULL AND COALESCE(role, 'lawyer') <> 'client'
    )
  );
