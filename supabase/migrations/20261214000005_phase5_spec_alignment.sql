-- ============================================================================
-- UniCase Phase 5 Spec Alignment Migration:
--   - Doctor & Nurse Applications + Private "credentials" Storage Bucket
--   - Mandatory TOTP MFA (aal2) Enforcement in RLS & RPCs
--   - access_requests, access_grants & category-scoped has_active_grant()
--   - find_for_request() returning NO patient PII + lookup rate limiting
-- ============================================================================

-- 1. Extend doctor_status & create staff_application_status for nurses
ALTER TYPE public.doctor_status ADD VALUE IF NOT EXISTS 'rejected';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'staff_application_status'
  ) THEN
    CREATE TYPE public.staff_application_status AS ENUM (
      'pending',
      'verified',
      'rejected',
      'suspended'
    );
  END IF;
END$$;

-- 2. Extend doctors & nurses tables with application + document metadata
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS official_email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS id_document_path text,
  ADD COLUMN IF NOT EXISTS certificate_path text,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

CREATE INDEX IF NOT EXISTS idx_doctors_hospital_id ON public.doctors(hospital_id);

ALTER TABLE public.nurses
  ADD COLUMN IF NOT EXISTS status public.staff_application_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS registration_no text,
  ADD COLUMN IF NOT EXISTS official_email text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS id_document_path text,
  ADD COLUMN IF NOT EXISTS certificate_path text,
  ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

CREATE INDEX IF NOT EXISTS idx_nurses_status ON public.nurses(status);
CREATE INDEX IF NOT EXISTS idx_nurses_verified_by ON public.nurses(verified_by);

-- Append doctor_user_id to verified_doctors_view so proactive sharing targets grantee_user_id
CREATE OR REPLACE VIEW public.verified_doctors_view
WITH (security_barrier = true)
AS
SELECT
  d.id AS doctor_id,
  d.display_name,
  d.specialty,
  d.is_demo,
  h.id AS hospital_id,
  h.name AS hospital_name,
  h.city AS hospital_city,
  h.state AS hospital_state,
  d.user_id AS doctor_user_id
FROM public.doctors d
LEFT JOIN public.doctor_hospitals dh ON dh.doctor_id = d.id
LEFT JOIN public.hospitals h ON h.id = dh.hospital_id
WHERE d.status = 'verified';

REVOKE ALL ON public.verified_doctors_view FROM PUBLIC, anon;
GRANT SELECT ON public.verified_doctors_view TO authenticated;

-- Protect nurses verification fields from self-modification
CREATE OR REPLACE FUNCTION public.nurses_protect_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (NEW.status IS DISTINCT FROM OLD.status)
     OR (NEW.verified_by IS DISTINCT FROM OLD.verified_by)
     OR (NEW.verified_at IS DISTINCT FROM OLD.verified_at)
     OR (NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason) THEN
    IF auth.uid() IS NOT NULL
       AND NOT public.has_role(auth.uid(), 'super_admin')
       AND NOT public.is_hospital_admin_of(auth.uid(), NEW.hospital_id) THEN
      RAISE EXCEPTION 'Only an administrator can change nurse verification status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_nurses_protect_verification ON public.nurses;
CREATE TRIGGER trg_nurses_protect_verification
  BEFORE UPDATE ON public.nurses
  FOR EACH ROW EXECUTE FUNCTION public.nurses_protect_verification();

-- Allow nurse applicants to submit & read their own pending application
DROP POLICY IF EXISTS nurses_insert_admin ON public.nurses;
CREATE POLICY nurses_insert_applicant_or_admin
  ON public.nurses FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id = auth.uid() AND status = 'pending')
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

DROP POLICY IF EXISTS nurses_update_admin ON public.nurses;
CREATE POLICY nurses_update_applicant_or_admin
  ON public.nurses FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

-- ============================================================================
-- 3. Private Storage Bucket "credentials" & RLS (Applicant + Super Admin / Hospital Admin)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'credentials',
  'credentials',
  false,
  20971520,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/heic',
    'image/heif',
    'application/pdf'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 20971520,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.can_access_credential_path(object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  first_segment text;
  applicant_uid uuid;
BEGIN
  IF auth.uid() IS NULL OR object_name IS NULL OR position('..' IN object_name) > 0 THEN
    RETURN false;
  END IF;

  first_segment := split_part(object_name, '/', 1);
  IF first_segment !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    RETURN false;
  END IF;

  applicant_uid := first_segment::uuid;

  IF applicant_uid = auth.uid() OR public.has_role(auth.uid(), 'super_admin') THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.nurses n
    WHERE n.user_id = applicant_uid
      AND public.is_hospital_admin_of(auth.uid(), n.hospital_id)
  );
END;
$$;

DROP POLICY IF EXISTS storage_credentials_insert_own ON storage.objects;
CREATE POLICY storage_credentials_insert_own
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'credentials'
    AND split_part(name, '/', 1) = auth.uid()::text
  );

DROP POLICY IF EXISTS storage_credentials_select_authorized ON storage.objects;
CREATE POLICY storage_credentials_select_authorized
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'credentials'
    AND public.can_access_credential_path(name)
  );

-- ============================================================================
-- 4. Atomic Admin Approval / Rejection RPCs (Doctors & Nurses)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.approve_doctor_application(target_doctor_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  doc_rec public.doctors%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'super_admin') THEN
    RAISE EXCEPTION 'Only a super_admin can approve doctor applications';
  END IF;

  SELECT * INTO doc_rec FROM public.doctors WHERE id = target_doctor_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor application not found';
  END IF;

  UPDATE public.doctors
  SET status = 'verified',
      verified_by = auth.uid(),
      verified_at = now(),
      rejection_reason = NULL
  WHERE id = target_doctor_id;

  IF doc_rec.user_id IS NOT NULL THEN
    UPDATE public.profiles
    SET role = 'doctor',
        hospital_id = COALESCE(doc_rec.hospital_id, hospital_id)
    WHERE id = doc_rec.user_id;
  END IF;

  IF doc_rec.hospital_id IS NOT NULL THEN
    INSERT INTO public.doctor_hospitals (doctor_id, hospital_id)
    VALUES (doc_rec.id, doc_rec.hospital_id)
    ON CONFLICT (doctor_id, hospital_id) DO NOTHING;
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'doctor_approved',
    jsonb_build_object(
      'doctor_id', doc_rec.id,
      'applicant_user_id', doc_rec.user_id,
      'registration_no', doc_rec.registration_no
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_doctor_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_doctor_application(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_doctor_application(target_doctor_id uuid, reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  doc_rec public.doctors%ROWTYPE;
  clean_reason text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'super_admin') THEN
    RAISE EXCEPTION 'Only a super_admin can reject doctor applications';
  END IF;

  clean_reason := trim(COALESCE(reason, ''));
  IF char_length(clean_reason) < 3 THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  SELECT * INTO doc_rec FROM public.doctors WHERE id = target_doctor_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor application not found';
  END IF;

  UPDATE public.doctors
  SET status = 'rejected'::public.doctor_status,
      rejection_reason = clean_reason,
      verified_by = auth.uid(),
      verified_at = now()
  WHERE id = target_doctor_id;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'doctor_rejected',
    jsonb_build_object(
      'doctor_id', doc_rec.id,
      'applicant_user_id', doc_rec.user_id,
      'reason', clean_reason
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_doctor_application(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_doctor_application(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.approve_nurse_application(target_nurse_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  nurse_rec public.nurses%ROWTYPE;
BEGIN
  SELECT * INTO nurse_rec FROM public.nurses WHERE id = target_nurse_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nurse application not found';
  END IF;

  IF auth.uid() IS NULL OR (
    NOT public.has_role(auth.uid(), 'super_admin')
    AND NOT public.is_hospital_admin_of(auth.uid(), nurse_rec.hospital_id)
  ) THEN
    RAISE EXCEPTION 'Only a hospital_admin of this hospital or super_admin can approve nurses';
  END IF;

  UPDATE public.nurses
  SET status = 'verified',
      verified_by = auth.uid(),
      verified_at = now(),
      rejection_reason = NULL
  WHERE id = target_nurse_id;

  UPDATE public.profiles
  SET role = 'nurse',
      hospital_id = nurse_rec.hospital_id
  WHERE id = nurse_rec.user_id;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'nurse_approved',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'applicant_user_id', nurse_rec.user_id,
      'hospital_id', nurse_rec.hospital_id
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_nurse_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_nurse_application(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_nurse_application(target_nurse_id uuid, reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  nurse_rec public.nurses%ROWTYPE;
  clean_reason text;
BEGIN
  SELECT * INTO nurse_rec FROM public.nurses WHERE id = target_nurse_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nurse application not found';
  END IF;

  IF auth.uid() IS NULL OR (
    NOT public.has_role(auth.uid(), 'super_admin')
    AND NOT public.is_hospital_admin_of(auth.uid(), nurse_rec.hospital_id)
  ) THEN
    RAISE EXCEPTION 'Only a hospital_admin of this hospital or super_admin can reject nurses';
  END IF;

  clean_reason := trim(COALESCE(reason, ''));
  IF char_length(clean_reason) < 3 THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  UPDATE public.nurses
  SET status = 'rejected',
      rejection_reason = clean_reason,
      verified_by = auth.uid(),
      verified_at = now()
  WHERE id = target_nurse_id;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'nurse_rejected',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'applicant_user_id', nurse_rec.user_id,
      'reason', clean_reason
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_nurse_application(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_nurse_application(uuid, text) TO authenticated;

-- ============================================================================
-- 5. Spec Consent Tables: access_requests & access_grants
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'access_request_status') THEN
    CREATE TYPE public.access_request_status AS ENUM (
      'pending',
      'approved',
      'denied',
      'expired'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'access_grant_status') THEN
    CREATE TYPE public.access_grant_status AS ENUM (
      'active',
      'revoked'
    );
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS public.access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  requester_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  requester_role text NOT NULL CHECK (requester_role IN ('doctor', 'nurse')),
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  requester_name text,
  hospital_name text,
  reason text,
  scope_requested jsonb NOT NULL DEFAULT '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb,
  status public.access_request_status NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_access_requests_patient_id ON public.access_requests(patient_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_requester_user_id ON public.access_requests(requester_user_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_hospital_id ON public.access_requests(hospital_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON public.access_requests(status);

DROP TRIGGER IF EXISTS trg_access_requests_updated_at ON public.access_requests;
CREATE TRIGGER trg_access_requests_updated_at
  BEFORE UPDATE ON public.access_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.access_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  grantee_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  grantee_role text NOT NULL CHECK (grantee_role IN ('doctor', 'nurse')),
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  grantee_name text,
  hospital_name text,
  scope jsonb NOT NULL DEFAULT '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  status public.access_grant_status NOT NULL DEFAULT 'active',
  granted_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_access_grants_patient_id ON public.access_grants(patient_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_grantee_user_id ON public.access_grants(grantee_user_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_hospital_id ON public.access_grants(hospital_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_granted_by ON public.access_grants(granted_by);
CREATE INDEX IF NOT EXISTS idx_access_grants_status ON public.access_grants(status);

DROP TRIGGER IF EXISTS trg_access_grants_updated_at ON public.access_grants;
CREATE TRIGGER trg_access_grants_updated_at
  BEFORE UPDATE ON public.access_grants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper: verified care-team check requiring TOTP MFA (aal2)
CREATE OR REPLACE FUNCTION public.is_verified_nurse(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.nurses n
    JOIN public.profiles p ON p.id = n.user_id
    WHERE n.user_id = uid
      AND n.status = 'verified'
      AND p.role = 'nurse'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_aal2()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(auth.jwt()->>'aal', '') = 'aal2';
$$;

-- Trigger rules for access_requests & access_grants
CREATE OR REPLACE FUNCTION public.access_requests_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  doc_name text;
  hosp_name text;
  hosp_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'New access requests must start with status pending';
    END IF;
    IF NEW.requester_user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Requester must match authenticated user';
    END IF;

    IF NEW.requester_role = 'nurse' THEN
      IF NOT public.is_verified_nurse(auth.uid()) THEN
        RAISE EXCEPTION 'Only verified clinic nurses can send nurse requests';
      END IF;
      NEW.scope_requested := '{"mode":"categories","categories":["patient_card","vitals","allergy_record"],"nurse_limited":true}'::jsonb;
      SELECT n.full_name, n.hospital_id, h.name
      INTO doc_name, hosp_id, hosp_name
      FROM public.nurses n
      LEFT JOIN public.hospitals h ON h.id = n.hospital_id
      WHERE n.user_id = auth.uid();
      NEW.requester_name := COALESCE(NULLIF(trim(NEW.requester_name), ''), NULLIF(doc_name, ''), 'Clinic Nurse');
      NEW.hospital_id := COALESCE(NEW.hospital_id, hosp_id);
      NEW.hospital_name := COALESCE(NEW.hospital_name, hosp_name);
    ELSE
      IF NOT public.is_verified_doctor(auth.uid()) THEN
        RAISE EXCEPTION 'Only verified doctors can send doctor requests';
      END IF;
      SELECT d.display_name, d.hospital_id, h.name
      INTO doc_name, hosp_id, hosp_name
      FROM public.doctors d
      LEFT JOIN public.hospitals h ON h.id = d.hospital_id
      WHERE d.user_id = auth.uid();
      NEW.requester_name := COALESCE(NULLIF(trim(NEW.requester_name), ''), doc_name, 'Doctor');
      NEW.hospital_id := COALESCE(NEW.hospital_id, hosp_id);
      NEW.hospital_name := COALESCE(NEW.hospital_name, hosp_name);
    END IF;

    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NOT public.can_approve_patient_consent(NEW.patient_id) THEN
      RAISE EXCEPTION 'Only the patient or authorized guardian can respond to requests';
    END IF;
    IF NEW.status IN ('approved', 'denied') AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.responded_at := now();
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_access_requests_enforce ON public.access_requests;
CREATE TRIGGER trg_access_requests_enforce
  BEFORE INSERT OR UPDATE ON public.access_requests
  FOR EACH ROW EXECUTE FUNCTION public.access_requests_enforce_rules();

CREATE OR REPLACE FUNCTION public.access_grants_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.can_approve_patient_consent(NEW.patient_id) THEN
    RAISE EXCEPTION 'Only the patient or authorized guardian can manage sharing grants';
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.granted_by := auth.uid();
    IF NEW.grantee_role = 'nurse' THEN
      NEW.scope := '{"mode":"categories","categories":["patient_card","vitals","allergy_record"],"nurse_limited":true}'::jsonb;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.patient_id IS DISTINCT FROM OLD.patient_id
       OR NEW.grantee_user_id IS DISTINCT FROM OLD.grantee_user_id THEN
      RAISE EXCEPTION 'Grant patient and grantee cannot change';
    END IF;
    IF NEW.status = 'revoked' AND OLD.status <> 'revoked' THEN
      NEW.revoked_at := now();
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_access_grants_enforce ON public.access_grants;
CREATE TRIGGER trg_access_grants_enforce
  BEFORE INSERT OR UPDATE ON public.access_grants
  FOR EACH ROW EXECUTE FUNCTION public.access_grants_enforce_rules();

-- ============================================================================
-- 6. Category-Scoped has_active_grant(patient_id, category default null) + AAL2
-- ============================================================================

CREATE OR REPLACE FUNCTION public.has_active_grant(
  target_patient_id uuid,
  requested_category text DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND public.is_aal2()
    AND (
      public.is_verified_doctor(auth.uid())
      OR public.is_verified_nurse(auth.uid())
    )
    AND EXISTS (
      SELECT 1
      FROM public.access_grants g
      WHERE g.patient_id = target_patient_id
        AND g.grantee_user_id = auth.uid()
        AND g.status = 'active'
        AND g.starts_at <= now()
        AND (g.expires_at IS NULL OR g.expires_at > now())
        AND (
          CASE
            -- Nurses are always restricted to intake & vitals limited scope
            WHEN g.grantee_role = 'nurse'
              OR COALESCE((g.scope->>'nurse_limited')::boolean, false) = true
            THEN (
              requested_category IS NULL
              OR requested_category IN ('patient_card', 'vitals', 'allergy_record', 'allergies')
            )
            -- Doctors with "all" scope can access every category
            WHEN COALESCE(g.scope->>'mode', '') = 'all'
            THEN true
            -- Summary card check allows any active doctor grant
            WHEN requested_category IS NULL OR requested_category = 'patient_card'
            THEN true
            -- Category match (including patient-friendly aliases)
            ELSE (
              COALESCE(g.scope->'categories', '[]'::jsonb) ? requested_category
              OR (requested_category = 'allergies' AND COALESCE(g.scope->'categories', '[]'::jsonb) ? 'allergy_record')
              OR (requested_category = 'allergy_record' AND COALESCE(g.scope->'categories', '[]'::jsonb) ? 'allergies')
              OR (requested_category = 'medicines' AND COALESCE(g.scope->'categories', '[]'::jsonb) ? 'prescription')
              OR (requested_category = 'surgeries' AND COALESCE(g.scope->'categories', '[]'::jsonb) ? 'surgery_record')
              OR (requested_category = 'vaccinations' AND COALESCE(g.scope->'categories', '[]'::jsonb) ? 'vaccination')
            )
          END
        )
    );
$$;

-- Storage helper checking medical_files category against has_active_grant
CREATE OR REPLACE FUNCTION public.can_read_medical_file_path_v2(object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  first_segment text;
  parsed_patient_id uuid;
  file_cat text;
BEGIN
  IF object_name IS NULL OR position('..' IN object_name) > 0 THEN
    RETURN false;
  END IF;

  first_segment := split_part(object_name, '/', 1);
  IF first_segment !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    RETURN false;
  END IF;

  parsed_patient_id := first_segment::uuid;

  IF public.can_access_patient_records(parsed_patient_id) THEN
    RETURN true;
  END IF;

  SELECT mf.category::text INTO file_cat
  FROM public.medical_files mf
  WHERE mf.file_path = object_name
    AND mf.patient_id = parsed_patient_id
    AND mf.is_active = true
  LIMIT 1;

  IF file_cat IS NULL THEN
    RETURN false;
  END IF;

  RETURN public.has_active_grant(parsed_patient_id, file_cat);
END;
$$;

-- ============================================================================
-- 7. find_for_request(universal_id): NO patient name, NO PII, rate-limited + logged
-- ============================================================================

DROP FUNCTION IF EXISTS public.lookup_patient_for_consent(text);

CREATE OR REPLACE FUNCTION public.find_for_request(input_universal_id text)
RETURNS TABLE (
  card_exists boolean,
  patient_id uuid,
  universal_id text,
  rate_limited boolean
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  normalized text;
  recent_lookups int;
  matched_patient_id uuid;
  matched_uid text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (TOTP) is required before searching a Health Card';
  END IF;

  IF NOT (public.is_verified_doctor(auth.uid()) OR public.is_verified_nurse(auth.uid())) THEN
    RAISE EXCEPTION 'Only verified doctors and verified nurses can search for a Health Card';
  END IF;

  -- Rate-limit: max 20 lookups per 5 minutes per staff user
  SELECT count(*) INTO recent_lookups
  FROM public.audit_logs
  WHERE user_id = auth.uid()
    AND action IN ('card_lookup', 'card_lookup_not_found')
    AND created_at >= (now() - interval '5 minutes');

  IF recent_lookups >= 20 THEN
    INSERT INTO public.audit_logs (user_id, action, details)
    VALUES (
      auth.uid(),
      'card_lookup_rate_limited',
      jsonb_build_object('recent_lookups', recent_lookups)
    );
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, true;
    RETURN;
  END IF;

  normalized := upper(trim(COALESCE(input_universal_id, '')));
  IF NOT public.validate_universal_id(normalized) THEN
    INSERT INTO public.audit_logs (user_id, action, details)
    VALUES (
      auth.uid(),
      'card_lookup_not_found',
      jsonb_build_object('valid_format', false)
    );
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, false;
    RETURN;
  END IF;

  SELECT p.id, p.universal_id
  INTO matched_patient_id, matched_uid
  FROM public.patients p
  WHERE p.universal_id = normalized
    AND p.is_active = true
  LIMIT 1;

  IF matched_patient_id IS NULL THEN
    INSERT INTO public.audit_logs (user_id, action, details)
    VALUES (
      auth.uid(),
      'card_lookup_not_found',
      jsonb_build_object('valid_format', true, 'universal_id', normalized)
    );
    RETURN QUERY SELECT false, NULL::uuid, NULL::text, false;
    RETURN;
  END IF;

  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    auth.uid(),
    matched_patient_id,
    'card_lookup',
    jsonb_build_object('universal_id', matched_uid)
  );

  -- Return ONLY existence + ID so NO patient name or data leaks before approval
  RETURN QUERY SELECT true, matched_patient_id, matched_uid, false;
END;
$$;

REVOKE ALL ON FUNCTION public.find_for_request(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_for_request(text) TO authenticated;

-- ============================================================================
-- 8. RLS Policies for access_requests, access_grants & Patient Data Tables
-- ============================================================================

ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_grants ENABLE ROW LEVEL SECURITY;

CREATE POLICY access_requests_select_parties
  ON public.access_requests FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR (
      requester_user_id = auth.uid()
      AND public.is_aal2()
      AND (public.is_verified_doctor(auth.uid()) OR public.is_verified_nurse(auth.uid()))
    )
  );

CREATE POLICY access_requests_insert_staff
  ON public.access_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    requester_user_id = auth.uid()
    AND status = 'pending'
    AND public.is_aal2()
    AND (
      (requester_role = 'doctor' AND public.is_verified_doctor(auth.uid()))
      OR (requester_role = 'nurse' AND public.is_verified_nurse(auth.uid()))
    )
  );

CREATE POLICY access_requests_update_patient
  ON public.access_requests FOR UPDATE
  TO authenticated
  USING (public.can_approve_patient_consent(patient_id))
  WITH CHECK (public.can_approve_patient_consent(patient_id));

CREATE POLICY access_grants_select_parties
  ON public.access_grants FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR (
      grantee_user_id = auth.uid()
      AND public.is_aal2()
      AND (public.is_verified_doctor(auth.uid()) OR public.is_verified_nurse(auth.uid()))
    )
  );

CREATE POLICY access_grants_insert_patient
  ON public.access_grants FOR INSERT
  TO authenticated
  WITH CHECK (public.can_approve_patient_consent(patient_id));

CREATE POLICY access_grants_update_patient
  ON public.access_grants FOR UPDATE
  TO authenticated
  USING (public.can_approve_patient_consent(patient_id))
  WITH CHECK (public.can_approve_patient_consent(patient_id));

-- Update patient data SELECT policies to require has_active_grant(patient_id, category) + aal2
DROP POLICY IF EXISTS patients_select_consented_care_team ON public.patients;
CREATE POLICY patients_select_consented_care_team
  ON public.patients FOR SELECT
  TO authenticated
  USING (public.has_active_grant(id, 'patient_card'));

DROP POLICY IF EXISTS medical_files_select_authorized ON public.medical_files;
CREATE POLICY medical_files_select_authorized
  ON public.medical_files FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, category::text)
  );

DROP POLICY IF EXISTS family_history_select_authorized ON public.family_history;
CREATE POLICY family_history_select_authorized
  ON public.family_history FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'family_history')
  );

DROP POLICY IF EXISTS vitals_select_authorized ON public.vitals;
CREATE POLICY vitals_select_authorized
  ON public.vitals FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'vitals')
  );

DROP POLICY IF EXISTS storage_medical_files_select_authorized ON storage.objects;
CREATE POLICY storage_medical_files_select_authorized
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-files'
    AND public.can_read_medical_file_path_v2(name)
  );

-- Update Phase 3 baseline tables to use has_active_grant() + active patient check
DROP POLICY IF EXISTS patient_allergies_select_owner_or_guardian ON public.patient_allergies;
CREATE POLICY patient_allergies_select_authorized
  ON public.patient_allergies FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'allergies')
  );

DROP POLICY IF EXISTS patient_conditions_select_owner_or_guardian ON public.patient_conditions;
CREATE POLICY patient_conditions_select_authorized
  ON public.patient_conditions FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'conditions')
  );

DROP POLICY IF EXISTS patient_medicines_select_owner_or_guardian ON public.patient_medicines;
CREATE POLICY patient_medicines_select_authorized
  ON public.patient_medicines FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'medicines')
  );

DROP POLICY IF EXISTS patient_surgeries_select_owner_or_guardian ON public.patient_surgeries;
CREATE POLICY patient_surgeries_select_authorized
  ON public.patient_surgeries FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'surgeries')
  );

DROP POLICY IF EXISTS patient_vaccinations_select_owner_or_guardian ON public.patient_vaccinations;
CREATE POLICY patient_vaccinations_select_authorized
  ON public.patient_vaccinations FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'vaccinations')
  );
