-- ============================================================================
-- UniCase Phase 11 Migration: Fix Public Schema Table GRANTs, Function EXECUTE,
-- Profile Self-Role Protection & Default Privileges
-- Do NOT execute automatically; apply manually via Supabase CLI / SQL editor.
-- ============================================================================

-- ============================================================================
-- 1. Schema Usage & Creation Lockdown
-- ============================================================================

REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- ============================================================================
-- 2. Revoke TRUNCATE, REFERENCES, TRIGGER & All Stale Table/View Grants
--    from PUBLIC, anon, and authenticated across the entire public schema
-- ============================================================================

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  obj record;
BEGIN
  FOR obj IN
    SELECT schemaname, tablename AS relname
    FROM pg_tables
    WHERE schemaname = 'public'
    UNION ALL
    SELECT schemaname, viewname AS relname
    FROM pg_views
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format(
      'REVOKE ALL ON TABLE %I.%I FROM PUBLIC, anon, authenticated',
      obj.schemaname,
      obj.relname
    );
    EXECUTE format(
      'REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE %I.%I FROM PUBLIC, anon, authenticated',
      obj.schemaname,
      obj.relname
    );
    EXECUTE format(
      'GRANT ALL ON TABLE %I.%I TO service_role',
      obj.schemaname,
      obj.relname
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- 3. Explicit Least-Privilege Table & View GRANTs for authenticated
--    (Zero table/view grants for anon; every grant matches RLS policies)
-- ============================================================================

-- Core directory & staff tables
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.hospitals TO authenticated;
GRANT SELECT, UPDATE                 ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.doctors TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.doctor_hospitals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.nurses TO authenticated;
GRANT SELECT, INSERT, DELETE         ON TABLE public.hospital_admins TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON TABLE public.hospital_applications TO authenticated;

-- Patient core & guardianship (NO DELETE on patients — soft-deactivate only)
GRANT SELECT, INSERT, UPDATE         ON TABLE public.patients TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.guardian_links TO authenticated;

-- Server-only Universal ID register (SECURITY DEFINER only; no client grants)
REVOKE ALL ON TABLE public.issued_universal_ids FROM PUBLIC, anon, authenticated;

-- Append-only audit logs (SELECT + INSERT only; NO UPDATE, NO DELETE)
GRANT SELECT, INSERT                 ON TABLE public.audit_logs TO authenticated;

-- Patient registration history tables
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.patient_allergies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.patient_conditions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.patient_medicines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.patient_surgeries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.patient_vaccinations TO authenticated;

-- Records, vitals & family history
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.medical_files TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.family_history TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.vitals TO authenticated;

-- Consent, access requests & time-boxed grants (no DELETE policies)
GRANT SELECT, INSERT, UPDATE         ON TABLE public.patient_consents TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON TABLE public.access_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON TABLE public.access_grants TO authenticated;

-- Clinical workspace tables
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.allergies TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.conditions TO authenticated;
GRANT SELECT, INSERT                 ON TABLE public.visits TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.medicines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.surgeries TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.vaccinations TO authenticated;
GRANT SELECT, INSERT                 ON TABLE public.clinical_notes TO authenticated;

-- Transfers, emergency helpers & notifications
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.emergency_helpers TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON TABLE public.transfer_requests TO authenticated;
GRANT SELECT, UPDATE                 ON TABLE public.notifications TO authenticated;

-- Prescriptions & public lookup audit logs
GRANT SELECT, INSERT, UPDATE         ON TABLE public.prescriptions TO authenticated;
GRANT SELECT, INSERT                 ON TABLE public.prescription_items TO authenticated;
GRANT SELECT                         ON TABLE public.prescription_lookup_logs TO authenticated;

-- Verified doctors directory view (authenticated read-only)
GRANT SELECT                         ON TABLE public.verified_doctors_view TO authenticated;

-- ============================================================================
-- 4. Restrict public.profiles Updates So Users Cannot Change Their Own Role
--    (Preserves super_admin updating another user's role in AdminPage while
--     blocking self-role modification at BOTH RLS WITH CHECK & trigger levels)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_hospital_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT hospital_id
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = public.current_user_role()
    AND hospital_id IS NOT DISTINCT FROM public.current_user_hospital_id()
  );

CREATE OR REPLACE FUNCTION public.profiles_protect_role_and_hospital()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Profile id cannot be modified';
    END IF;

    IF OLD.id = auth.uid() AND (NEW.role IS DISTINCT FROM OLD.role) THEN
      RAISE EXCEPTION 'Users cannot change their own role';
    END IF;

    IF (NEW.role IS DISTINCT FROM OLD.role)
       OR (NEW.hospital_id IS DISTINCT FROM OLD.hospital_id) THEN
      IF NOT public.has_role(auth.uid(), 'super_admin') THEN
        RAISE EXCEPTION 'Only a super_admin can change user roles or hospital assignments';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- 5. Function EXECUTE Privileges
--    - Keep generate_universal_id() & internal/trigger functions locked down
--    - Grant EXECUTE on RLS helper functions & app RPCs to authenticated
--    - Grant EXECUTE to anon ONLY on get_public_prescription(text)
-- ============================================================================

-- Lock down ALL functions in public first so no unreviewed function stays callable by PUBLIC/anon
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Explicitly keep server-only generators locked down
REVOKE ALL ON FUNCTION public.generate_universal_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.patients_set_universal_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_prescription_token() FROM PUBLIC, anon, authenticated;

-- Public prescription lookup (the ONLY function callable by anon, used by /rx/:token & Edge Function)
GRANT EXECUTE ON FUNCTION public.get_public_prescription(text) TO anon, authenticated;

-- RLS & Storage helper functions (used in RLS policies evaluated as authenticated)
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.user_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_hospital_admin_of(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_verified_doctor(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_verified_nurse(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_clinic_nurse(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_guardian_of(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_guardian_approver(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_emergency_helper_of(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_patient_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_patient_records(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_patient_records(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_approve_patient_consent(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_active_consent(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_active_grant(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_aal2() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_medical_file_path(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_medical_file_path(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_medical_file_path_v2(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_upload_medical_file_path_v2(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_credential_path(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_universal_id(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extract_request_ip() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_hospital_id() TO authenticated;

-- Authenticated application RPCs
-- (removed, function no longer exists) GRANT EXECUTE ON FUNCTION public.lookup_patient_for_consent(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.find_for_request(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_doctor_application(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_doctor_application(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_nurse_application(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_nurse_application(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_patient_timeline(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_record_access(uuid, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_patient_audit_feed(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_emergency_helper_candidate(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_requests() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_transfer_request(uuid, uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_transfer_summary(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_transfer_request(uuid, text, jsonb, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_to_access_request(uuid, text, jsonb, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_doctor_transfers() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_patient_transfer_requests(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_doctor_prescription(uuid, text, text, date, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.disable_prescription(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.directory_search(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_hospital_application(uuid, text, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_hospital_application(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_hospital_application(uuid, text) TO authenticated;

-- ============================================================================
-- 6. Sequences & ALTER DEFAULT PRIVILEGES for Future Objects
--    Ensures future tables never lose CRUD grants or accidentally grant
--    TRUNCATE/REFERENCES/TRIGGER or anon access
-- ============================================================================

REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO service_role;

-- Also normalize default privileges if objects are created by postgres or supabase_admin
DO $$
DECLARE
  creator_role text;
BEGIN
  FOREACH creator_role IN ARRAY ARRAY['postgres', 'supabase_admin'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = creator_role)
       AND creator_role <> current_user THEN
      BEGIN
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM PUBLIC, anon, authenticated',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON TABLES TO service_role',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO authenticated',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated',
          creator_role
        );
        EXECUTE format(
          'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role',
          creator_role
        );
      EXCEPTION
        WHEN insufficient_privilege OR undefined_object THEN
          NULL;
      END;
    END IF;
  END LOOP;
END;
$$;
