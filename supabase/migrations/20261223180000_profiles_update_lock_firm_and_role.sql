-- Users can update their own profile, but firm_id and role must stay the same.
-- WITH CHECK compares the new row to the stored firm_id and role.
-- Do not edit older profile policies; this replaces the update policy only.

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND firm_id IS NOT DISTINCT FROM (
      SELECT p.firm_id
      FROM public.profiles AS p
      WHERE p.id = auth.uid()
    )
    AND role IS NOT DISTINCT FROM (
      SELECT p.role
      FROM public.profiles AS p
      WHERE p.id = auth.uid()
    )
  );
