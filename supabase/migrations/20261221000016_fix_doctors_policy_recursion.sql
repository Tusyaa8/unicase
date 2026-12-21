-- Migration: 20261221000016_fix_doctors_policy_recursion.sql
-- Purpose: Fix Postgres error 42P17 ("infinite recursion detected in policy for relation doctors")
--          caused by mutual RLS references between public.doctors and public.doctor_hospitals,
--          and fix the unqualified `dh.doctor_id = id` scoping bug inside doctors_select_authorized.
--
-- Scope: Only adds two SECURITY DEFINER helpers and recreates the 4 recursive policies.
--        Does NOT alter consent logic, MFA (aal2), table grants, audit_logs triggers,
--        verified_doctors_view, or the Health Card trigger.

-- ============================================================================
-- 1. SECURITY DEFINER RLS helper functions (bypass RLS on the target table)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_own_doctor_row(target_doctor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctors d
    WHERE d.id = target_doctor_id
      AND d.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_hospital_admin_for_doctor(target_doctor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctor_hospitals dh
    WHERE dh.doctor_id = target_doctor_id
      AND public.is_hospital_admin_of(auth.uid(), dh.hospital_id)
  );
$$;

REVOKE ALL ON FUNCTION public.is_own_doctor_row(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_own_doctor_row(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.is_hospital_admin_for_doctor(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_hospital_admin_for_doctor(uuid) TO authenticated;

-- ============================================================================
-- 2. Recreate the 4 policies with zero direct cross-table queries
-- ============================================================================

DROP POLICY IF EXISTS doctors_select_authorized ON public.doctors;
CREATE POLICY doctors_select_authorized
  ON public.doctors FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_for_doctor(id)
  );

DROP POLICY IF EXISTS doctor_hospitals_select_authorized ON public.doctor_hospitals;
CREATE POLICY doctor_hospitals_select_authorized
  ON public.doctor_hospitals FOR SELECT
  TO authenticated
  USING (
    status = 'active'
    OR public.is_own_doctor_row(doctor_id)
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS doctor_hospitals_update_doctor_or_admin ON public.doctor_hospitals;
CREATE POLICY doctor_hospitals_update_doctor_or_admin
  ON public.doctor_hospitals FOR UPDATE
  TO authenticated
  USING (
    public.is_own_doctor_row(doctor_id)
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  )
  WITH CHECK (
    public.is_own_doctor_row(doctor_id)
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

DROP POLICY IF EXISTS doctor_hospitals_insert_doctor_or_admin ON public.doctor_hospitals;
CREATE POLICY doctor_hospitals_insert_doctor_or_admin
  ON public.doctor_hospitals FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      status = 'pending'
      AND public.is_own_doctor_row(doctor_id)
    )
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );
