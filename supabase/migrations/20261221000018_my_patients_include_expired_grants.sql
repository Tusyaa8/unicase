-- Migration: 20261221000018_my_patients_include_expired_grants.sql
-- Purpose:
--   Update public.get_my_patients() so that the doctor's "My patients" list includes:
--     1. Every active patient whose primary_doctor_id is this doctor, AND
--     2. Every active patient with an active OR expired access_grant for this doctor
--        (access_grants.status = 'active' and starts_at <= now(), regardless of whether
--         expires_at is in the future, NULL, or already passed).
--
--   Status rules returned by get_my_patients():
--     - 'shared'  : an active, non-expired grant exists (status = 'active', starts_at <= now(), expires_at IS NULL OR > now())
--     - 'expired' : no active grant, but a previously active grant has passed expires_at (status = 'active', expires_at <= now())
--     - 'waiting' : primary doctor with no active or expired grant (including after "Stop sharing" sets status = 'revoked')
--
--   Note on revoked grants ("Stop sharing"):
--     - A revoked grant (status = 'revoked') does NOT count as 'shared' or 'expired'.
--     - If the patient kept this doctor as primary_doctor_id, they stay in the list as 'waiting'.
--     - If they did NOT keep this doctor as primary_doctor_id, they leave the list.
--
-- Privacy guarantees (unchanged):
--   - NO new SELECT policy on public.patients.
--   - has_active_grant() and aal2 requirements remain completely unchanged.
--   - Doctor never appears as their own patient (p.owner_user_id <> caller_uid).
--   - Returns ONLY non-medical fields: name, age_years, Health Card number, and access status.
--   - Every list lookup is recorded in public.audit_logs as 'my_patients_list_viewed'.
--   - EXECUTE granted to authenticated ONLY (revoked from PUBLIC and anon).

-- Safe idempotent index check
CREATE INDEX IF NOT EXISTS idx_patients_primary_doctor_id
  ON public.patients(primary_doctor_id);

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
            -- Includes BOTH active (unexpired/no-expiry) AND expired grants;
            -- excludes revoked grants ("Stop sharing") for non-primary doctors.
            AND g.status = 'active'
            AND g.starts_at <= now()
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
      AND g.starts_at <= now()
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
      WHEN eg.expired_at IS NOT NULL THEN 2
      ELSE 1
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
