-- ============================================================================
-- UniCase Phase 5 Migration: Doctor & Nurse Accounts, Patient Consent & RLS
-- ============================================================================

-- 1. Enums for consent lifecycle
CREATE TYPE public.consent_status AS ENUM (
  'pending',
  'approved',
  'denied',
  'revoked',
  'expired'
);

CREATE TYPE public.consent_scope AS ENUM (
  'full_records',
  'summary_only'
);

-- 2. Patient Consents Table ("Share with my doctor")
CREATE TABLE public.patient_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  doctor_id uuid REFERENCES public.doctors(id) ON DELETE CASCADE,
  nurse_id uuid REFERENCES public.nurses(id) ON DELETE CASCADE,
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status public.consent_status NOT NULL DEFAULT 'pending',
  scope public.consent_scope NOT NULL DEFAULT 'full_records',
  reason text,
  expires_at timestamptz,
  responded_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patient_consents_target_required CHECK (
    doctor_id IS NOT NULL OR nurse_id IS NOT NULL OR hospital_id IS NOT NULL
  )
);

-- Indexes on all FKs and status
CREATE INDEX idx_patient_consents_patient_id ON public.patient_consents(patient_id);
CREATE INDEX idx_patient_consents_doctor_id ON public.patient_consents(doctor_id);
CREATE INDEX idx_patient_consents_nurse_id ON public.patient_consents(nurse_id);
CREATE INDEX idx_patient_consents_hospital_id ON public.patient_consents(hospital_id);
CREATE INDEX idx_patient_consents_requested_by ON public.patient_consents(requested_by);
CREATE INDEX idx_patient_consents_approved_by ON public.patient_consents(approved_by);
CREATE INDEX idx_patient_consents_status ON public.patient_consents(status);

CREATE TRIGGER trg_patient_consents_updated_at
  BEFORE UPDATE ON public.patient_consents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. SECURITY DEFINER Consent & Care-Team Helper Functions
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_clinic_nurse(uid uuid)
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
      AND p.role = 'nurse'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_approve_patient_consent(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.patients p
    WHERE p.id = target_patient_id
      AND p.is_active = true
      AND (
        p.owner_user_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.guardian_links gl
          WHERE gl.patient_id = p.id
            AND gl.guardian_user_id = auth.uid()
            AND gl.status = 'approved'
            AND gl.can_approve_access = true
        )
      )
  );
$$;

-- Active consent check: unverified or suspended doctors ALWAYS return false.
CREATE OR REPLACE FUNCTION public.has_active_consent(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.patient_consents pc
    WHERE pc.patient_id = target_patient_id
      AND pc.status = 'approved'
      AND (pc.expires_at IS NULL OR pc.expires_at > now())
      AND (
        EXISTS (
          SELECT 1
          FROM public.doctors d
          WHERE d.id = pc.doctor_id
            AND d.user_id = auth.uid()
            AND d.status = 'verified'
        )
        OR EXISTS (
          SELECT 1
          FROM public.nurses n
          JOIN public.profiles p ON p.id = n.user_id
          WHERE n.user_id = auth.uid()
            AND p.role = 'nurse'
            AND (
              n.id = pc.nurse_id
              OR (pc.hospital_id IS NOT NULL AND pc.hospital_id = n.hospital_id)
            )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_patient_records(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.can_access_patient_records(target_patient_id)
      OR public.has_active_consent(target_patient_id);
$$;

CREATE OR REPLACE FUNCTION public.can_read_medical_file_path(object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  first_segment text;
  parsed_patient_id uuid;
BEGIN
  IF object_name IS NULL OR position('..' IN object_name) > 0 THEN
    RETURN false;
  END IF;

  first_segment := split_part(object_name, '/', 1);
  IF first_segment !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    RETURN false;
  END IF;

  parsed_patient_id := first_segment::uuid;
  RETURN public.can_view_patient_records(parsed_patient_id);
END;
$$;

-- ============================================================================
-- 4. Consent Integrity Trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION public.patient_consents_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.can_approve_patient_consent(NEW.patient_id) THEN
      IF NEW.status <> 'pending' OR NEW.approved_by IS NOT NULL THEN
        RAISE EXCEPTION 'Only the patient or an authorized guardian can approve sharing';
      END IF;
    ELSE
      IF NEW.status = 'approved' THEN
        NEW.approved_by := auth.uid();
        NEW.responded_at := COALESCE(NEW.responded_at, now());
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.patient_id IS DISTINCT FROM OLD.patient_id
       OR NEW.requested_by IS DISTINCT FROM OLD.requested_by THEN
      RAISE EXCEPTION 'Consent patient or requester cannot be changed';
    END IF;

    IF NOT public.can_approve_patient_consent(NEW.patient_id) THEN
      RAISE EXCEPTION 'Only the patient or an authorized guardian can update consent';
    END IF;

    IF NEW.status IN ('approved', 'denied') AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.approved_by := auth.uid();
      NEW.responded_at := now();
    END IF;

    IF NEW.status = 'revoked' AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.revoked_at := now();
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_patient_consents_enforce
  BEFORE INSERT OR UPDATE ON public.patient_consents
  FOR EACH ROW EXECUTE FUNCTION public.patient_consents_enforce_rules();

-- ============================================================================
-- 5. Safe Patient Lookup by Health Card Code (for Verified Doctors & Nurses)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.lookup_patient_for_consent(card_code text)
RETURNS TABLE (
  patient_id uuid,
  universal_id text,
  full_name text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  normalized text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (public.is_verified_doctor(auth.uid()) OR public.is_clinic_nurse(auth.uid())) THEN
    RAISE EXCEPTION 'Only verified doctors and clinic nurses can look up a Health Card';
  END IF;

  normalized := upper(trim(COALESCE(card_code, '')));
  IF NOT public.validate_universal_id(normalized) THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT p.id, p.universal_id, p.full_name
  FROM public.patients p
  WHERE p.universal_id = normalized
    AND p.is_active = true
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_patient_for_consent(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_patient_for_consent(text) TO authenticated;

-- ============================================================================
-- 6. RLS on patient_consents & Consented Read Policies on Records
-- ============================================================================

ALTER TABLE public.patient_consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY patient_consents_select_parties
  ON public.patient_consents FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR requested_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.id = doctor_id AND d.user_id = auth.uid() AND d.status = 'verified'
    )
    OR EXISTS (
      SELECT 1 FROM public.nurses n
      JOIN public.profiles p ON p.id = n.user_id
      WHERE n.user_id = auth.uid() AND p.role = 'nurse'
        AND (n.id = nurse_id OR (hospital_id IS NOT NULL AND hospital_id = n.hospital_id))
    )
  );

CREATE POLICY patient_consents_insert_parties
  ON public.patient_consents FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND (
      public.can_approve_patient_consent(patient_id)
      OR (
        status = 'pending'
        AND (
          public.is_verified_doctor(auth.uid())
          OR public.is_clinic_nurse(auth.uid())
        )
      )
    )
  );

CREATE POLICY patient_consents_update_patient_approver
  ON public.patient_consents FOR UPDATE
  TO authenticated
  USING (public.can_approve_patient_consent(patient_id))
  WITH CHECK (public.can_approve_patient_consent(patient_id));

-- Add consented care-team read access to patients
CREATE POLICY patients_select_consented_care_team
  ON public.patients FOR SELECT
  TO authenticated
  USING (public.has_active_consent(id));

-- Update read policies on medical_files, family_history, vitals & storage
DROP POLICY IF EXISTS medical_files_select_patient_or_guardian ON public.medical_files;
CREATE POLICY medical_files_select_authorized
  ON public.medical_files FOR SELECT
  TO authenticated
  USING (public.can_view_patient_records(patient_id));

DROP POLICY IF EXISTS family_history_select_patient_or_guardian ON public.family_history;
CREATE POLICY family_history_select_authorized
  ON public.family_history FOR SELECT
  TO authenticated
  USING (public.can_view_patient_records(patient_id));

DROP POLICY IF EXISTS vitals_select_patient_or_guardian ON public.vitals;
CREATE POLICY vitals_select_authorized
  ON public.vitals FOR SELECT
  TO authenticated
  USING (public.can_view_patient_records(patient_id));

DROP POLICY IF EXISTS storage_medical_files_select ON storage.objects;
CREATE POLICY storage_medical_files_select_authorized
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-files'
    AND public.can_read_medical_file_path(name)
  );
