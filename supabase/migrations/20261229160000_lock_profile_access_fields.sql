-- Row access depends on profiles.firm_id, role, and client_id, so users must not set
-- them. Only service-role code (signup, firm registration, client linking) assigns them.

-- Self-insert is the ensureProfileForUser fallback: a bare profile with no access.
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND firm_id IS NULL
    AND client_id IS NULL
    AND COALESCE(role, 'lawyer') = 'lawyer'
    AND COALESCE(is_dev_sudo, false) = false
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND firm_id IS NOT DISTINCT FROM (SELECT p.firm_id FROM public.profiles AS p WHERE p.id = auth.uid())
    AND role IS NOT DISTINCT FROM (SELECT p.role FROM public.profiles AS p WHERE p.id = auth.uid())
    AND client_id IS NOT DISTINCT FROM (SELECT p.client_id FROM public.profiles AS p WHERE p.id = auth.uid())
    AND is_dev_sudo IS NOT DISTINCT FROM (SELECT p.is_dev_sudo FROM public.profiles AS p WHERE p.id = auth.uid())
  );
