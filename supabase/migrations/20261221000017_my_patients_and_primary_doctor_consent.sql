-- Migration: 20261221000017_my_patients_and_primary_doctor_consent.sql
-- Purpose:
--   1. Add partial index on patients.primary_doctor_id for active patients.
--   2. Add SECURITY DEFINER RPC get_my_patients() so verified doctors (with aal2)
--      can see patients who chose them as primary_doctor_id (plus patients with an
--      active grant for that doctor) WITHOUT adding any broad SELECT policy on patients.
--      Returns ONLY name, age, Health Card number, and access status (nothing medical),
--      excludes the doctor's own patient record, and logs every call to audit_logs.
--   3. Add SECURITY DEFINER RPC create_primary_doctor_access_request() so when a patient
--      chooses a primary doctor and selects "No, not now" (or skips), a normal pending
--      access_request is created labelled "You chose Dr. X as your doctor".
--
-- Privacy guarantees:
--   - NO new SELECT policy on public.patients.
--   - has_active_grant() and aal2 requirements remain completely unchanged.
--   - EXECUTE granted to authenticated ONLY (revoked from PUBLIC and anon).

-- ============================================================================
-- 1. Index on patients.primary_doctor_id (fast lookup for get_my_patients)
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_patients_primary_doctor_id
  ON public.patients(primary_doctor_id);

CREATE INDEX IF NOT EXISTS idx_patients_primary_doctor_active
  ON public.patients(primary_doctor_id)
  WHERE is_active = true AND primary_doctor_id IS NOT NULL;

-- ============================================================================
-- 2. SECURITY DEFINER RPC: public.get_my_patients()
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_my_patients()
RETURNS TABLE (
  patient_id uuid,
  full_name text,
  age_years integer,
  universal_id text,
  access_status text,
  shared_until timestamptz,
  has_active_grant boolean,
  is_primary_doctor boolean,
  has_pending_request boolean,
  pending_request_created_at timestamptz,
  pending_request_reason text
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  doc_id uuid;
  returned_count integer := 0;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-factor authentication (aal2) is required';
  END IF;

  IF NOT public.is_verified_doctor(caller_uid) THEN
    RAISE EXCEPTION 'Only verified doctors can view their patient list';
  END IF;

  SELECT d.id
  INTO doc_id
  FROM public.doctors d
  WHERE d.user_id = caller_uid
    AND d.status = 'verified'
  LIMIT 1;

  IF doc_id IS NULL THEN
    RAISE EXCEPTION 'Verified doctor record not found';
  END IF;

  RETURN QUERY
  WITH matching_patients AS (
    SELECT p.id, p.full_name, p.dob, p.universal_id, (p.primary_doctor_id = doc_id) AS is_primary
    FROM public.patients p
    WHERE p.is_active = true
      -- A doctor never sees themselves as their own patient in the doctor workspace.
      AND p.owner_user_id <> caller_uid
      AND (
        p.primary_doctor_id = doc_id
        OR EXISTS (
          SELECT 1
          FROM public.access_grants g
          WHERE g.patient_id = p.id
            AND g.grantee_user_id = caller_uid
            AND g.status = 'active'
            AND g.starts_at <= now()
            AND (g.expires_at IS NULL OR g.expires_at > now())
        )
      )
  ),
  active_grants AS (
    SELECT
      g.patient_id,
      true AS has_active,
      -- Prefer a grant with no expiry ("until I stop it"), otherwise the latest expiry.
      CASE
        WHEN bool_or(g.expires_at IS NULL) THEN NULL::timestamptz
        ELSE max(g.expires_at)
      END AS active_until
    FROM public.access_grants g
    WHERE g.grantee_user_id = caller_uid
      AND g.status = 'active'
      AND g.starts_at <= now()
      AND (g.expires_at IS NULL OR g.expires_at > now())
    GROUP BY g.patient_id
  ),
  expired_grants AS (
    SELECT DISTINCT ON (g.patient_id)
      g.patient_id,
      g.expires_at AS expired_at
    FROM public.access_grants g
    WHERE g.grantee_user_id = caller_uid
      AND g.status = 'active'
      AND g.expires_at IS NOT NULL
      AND g.expires_at <= now()
    ORDER BY g.patient_id, g.expires_at DESC
  ),
  pending_reqs AS (
    SELECT DISTINCT ON (ar.patient_id)
      ar.patient_id,
      ar.created_at,
      ar.reason
    FROM public.access_requests ar
    WHERE ar.requester_user_id = caller_uid
      AND ar.status = 'pending'
      AND ar.expires_at > now()
    ORDER BY ar.patient_id, ar.created_at DESC
  )
  SELECT
    mp.id AS patient_id,
    mp.full_name,
    CASE
      WHEN mp.dob IS NOT NULL THEN GREATEST(0, EXTRACT(YEAR FROM age(current_date, mp.dob))::integer)
      ELSE NULL::integer
    END AS age_years,
    mp.universal_id,
    CASE
      WHEN COALESCE(ag.has_active, false) THEN 'shared'
      WHEN eg.expired_at IS NOT NULL THEN 'expired'
      ELSE 'waiting'
    END AS access_status,
    CASE
      WHEN COALESCE(ag.has_active, false) THEN ag.active_until
      WHEN eg.expired_at IS NOT NULL THEN eg.expired_at
      ELSE NULL::timestamptz
    END AS shared_until,
    COALESCE(ag.has_active, false) AS has_active_grant,
    mp.is_primary AS is_primary_doctor,
    (pr.patient_id IS NOT NULL) AS has_pending_request,
    pr.created_at AS pending_request_created_at,
    pr.reason AS pending_request_reason
  FROM matching_patients mp
  LEFT JOIN active_grants ag ON ag.patient_id = mp.id
  LEFT JOIN expired_grants eg ON eg.patient_id = mp.id
  LEFT JOIN pending_reqs pr ON pr.patient_id = mp.id
  ORDER BY
    CASE
      WHEN COALESCE(ag.has_active, false) THEN 0
      WHEN eg.expired_at IS NOT NULL THEN 1
      ELSE 2
    END,
    mp.full_name ASC;

  GET DIAGNOSTICS returned_count = ROW_COUNT;

  -- Record every list lookup in audit_logs (no medical data logged).
  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'my_patients_list_viewed',
    jsonb_build_object(
      'doctor_id', doc_id,
      'returned_count', returned_count
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_patients() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_patients() TO authenticated;

-- ============================================================================
-- 3. Controlled patient-side pending request when choosing a primary doctor
--    and answering "No, not now" (or skipping consent for now).
-- ============================================================================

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
  is_primary_doc_self_req boolean := false;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'New access requests must start with status pending';
    END IF;

    -- Allow controlled insert strictly from public.create_primary_doctor_access_request()
    -- where the patient owner/guardian opted to defer consent for their chosen primary doctor.
    is_primary_doc_self_req :=
      COALESCE(current_setting('unicase.allow_primary_doctor_request', true), '') = '1';

    IF is_primary_doc_self_req THEN
      IF NEW.requester_role <> 'doctor' THEN
        RAISE EXCEPTION 'Primary doctor deferred request must be for a doctor';
      END IF;
      IF NOT public.can_approve_patient_consent(NEW.patient_id) THEN
        RAISE EXCEPTION 'Only the patient or authorized guardian can create this request';
      END IF;
      RETURN NEW;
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
    IF NEW.status = 'expired' AND OLD.status = 'pending' AND OLD.expires_at <= now() THEN
      RETURN NEW;
    END IF;
    IF OLD.status = 'pending' AND OLD.expires_at <= now() AND NEW.status = 'approved' THEN
      RAISE EXCEPTION 'This request has expired after 7 days and cannot be approved';
    END IF;
    IF NOT public.can_approve_patient_consent(NEW.patient_id) THEN
      RAISE EXCEPTION 'Only the patient, approved guardian, or active Emergency Helper can respond to requests';
    END IF;
    IF NEW.status IN ('approved', 'denied') AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.responded_at := now();
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_primary_doctor_access_request(
  target_patient_id uuid,
  target_doctor_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  pat_rec public.patients%ROWTYPE;
  doc_rec public.doctors%ROWTYPE;
  hosp_name text;
  existing_req_id uuid;
  new_req_id uuid;
  resolved_hosp_id uuid;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF target_patient_id IS NULL OR target_doctor_id IS NULL THEN
    RETURN NULL;
  END IF;

  IF NOT public.can_approve_patient_consent(target_patient_id) THEN
    RAISE EXCEPTION 'Only the patient or authorized guardian can manage sharing for this Health Card';
  END IF;

  SELECT *
  INTO pat_rec
  FROM public.patients
  WHERE id = target_patient_id
    AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active Health Card not found';
  END IF;

  IF pat_rec.primary_doctor_id IS DISTINCT FROM target_doctor_id THEN
    RAISE EXCEPTION 'The selected doctor is not this patient''s primary doctor';
  END IF;

  SELECT *
  INTO doc_rec
  FROM public.doctors
  WHERE id = target_doctor_id
    AND status = 'verified';

  -- Demo directory-only doctors without an auth account cannot receive live requests.
  IF NOT FOUND OR doc_rec.user_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- Never create a self-request when a doctor owns their own Health Card.
  IF doc_rec.user_id = pat_rec.owner_user_id THEN
    RETURN NULL;
  END IF;

  -- Reuse an existing non-expired pending request instead of creating duplicates.
  SELECT ar.id
  INTO existing_req_id
  FROM public.access_requests ar
  WHERE ar.patient_id = target_patient_id
    AND ar.requester_user_id = doc_rec.user_id
    AND ar.status = 'pending'
    AND ar.expires_at > now()
  ORDER BY ar.created_at DESC
  LIMIT 1;

  IF existing_req_id IS NOT NULL THEN
    RETURN existing_req_id;
  END IF;

  resolved_hosp_id := COALESCE(pat_rec.primary_hospital_id, doc_rec.hospital_id);
  IF resolved_hosp_id IS NOT NULL THEN
    SELECT h.name INTO hosp_name FROM public.hospitals h WHERE h.id = resolved_hosp_id;
  END IF;

  PERFORM set_config('unicase.allow_primary_doctor_request', '1', true);

  INSERT INTO public.access_requests (
    patient_id,
    requester_user_id,
    requester_role,
    hospital_id,
    requester_name,
    hospital_name,
    reason,
    scope_requested,
    status
  )
  VALUES (
    target_patient_id,
    doc_rec.user_id,
    'doctor',
    resolved_hosp_id,
    doc_rec.display_name,
    hosp_name,
    'You chose ' || doc_rec.display_name || ' as your doctor',
    '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb,
    'pending'
  )
  RETURNING id INTO new_req_id;

  PERFORM set_config('unicase.allow_primary_doctor_request', '0', true);

  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    caller_uid,
    target_patient_id,
    'primary_doctor_access_requested',
    jsonb_build_object(
      'doctor_id', doc_rec.id,
      'doctor_user_id', doc_rec.user_id,
      'access_request_id', new_req_id
    )
  );

  RETURN new_req_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_primary_doctor_access_request(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_primary_doctor_access_request(uuid, uuid) TO authenticated;
