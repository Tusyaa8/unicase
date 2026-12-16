-- ============================================================================
-- UniCase Phase 11 Migration: Doctors Request to Join a Hospital &
-- Hospital Admin Verification + Hospital Portal RPCs
-- Do NOT execute automatically; apply manually via Supabase CLI / SQL editor.
-- ============================================================================

-- ============================================================================
-- 1. Enum & Schema Extensions (doctor_hospitals + nurses)
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'doctor_hospital_status'
  ) THEN
    CREATE TYPE public.doctor_hospital_status AS ENUM (
      'pending',
      'active',
      'rejected',
      'removed'
    );
  END IF;
END$$;

-- Allow hospital admins to remove nurses cleanly with a recorded reason
ALTER TYPE public.staff_application_status ADD VALUE IF NOT EXISTS 'removed';

-- Add membership lifecycle columns to doctor_hospitals.
-- Existing rows are preserved as 'active'; new rows default to 'pending'.
ALTER TABLE public.doctor_hospitals
  ADD COLUMN IF NOT EXISTS status public.doctor_hospital_status NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS requested_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS message text,
  ADD COLUMN IF NOT EXISTS decided_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS decided_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

ALTER TABLE public.doctor_hospitals
  ALTER COLUMN status SET DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_doctor_hospitals_status
  ON public.doctor_hospitals(status);
CREATE INDEX IF NOT EXISTS idx_doctor_hospitals_hospital_status
  ON public.doctor_hospitals(hospital_id, status);
CREATE INDEX IF NOT EXISTS idx_doctor_hospitals_decided_by
  ON public.doctor_hospitals(decided_by);

-- ============================================================================
-- 2. Directory View: Show ONLY VERIFIED doctors with ACTIVE hospital membership
-- ============================================================================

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
  h.area AS hospital_area,
  h.city AS hospital_city,
  h.state AS hospital_state,
  d.user_id AS doctor_user_id
FROM public.doctors d
JOIN public.doctor_hospitals dh
  ON dh.doctor_id = d.id
 AND dh.status = 'active'
JOIN public.hospitals h
  ON h.id = dh.hospital_id
 AND h.is_active = true
WHERE d.status = 'verified';

REVOKE ALL ON public.verified_doctors_view FROM PUBLIC, anon;
GRANT SELECT ON public.verified_doctors_view TO authenticated;

-- ============================================================================
-- 3. Membership RLS, Enforcement Triggers & Doctor Sign-Up Pending Sync
-- ============================================================================

CREATE OR REPLACE FUNCTION public.doctor_hospitals_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  is_doc_owner boolean := false;
  is_super boolean := false;
  is_hosp_admin boolean := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.doctors d
    WHERE d.id = NEW.doctor_id
      AND d.user_id = auth.uid()
  ) INTO is_doc_owner;

  is_super := public.has_role(auth.uid(), 'super_admin');
  is_hosp_admin := public.is_hospital_admin_of(auth.uid(), NEW.hospital_id);

  IF TG_OP = 'INSERT' THEN
    IF is_doc_owner AND NOT is_super AND NOT is_hosp_admin THEN
      NEW.status := 'pending';
      NEW.requested_at := COALESCE(NEW.requested_at, now());
      NEW.decided_by := NULL;
      NEW.decided_at := NULL;
      NEW.rejection_reason := NULL;
      RETURN NEW;
    END IF;

    IF is_super OR (is_hosp_admin AND NOT is_doc_owner) THEN
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Not authorized to create this hospital membership';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.doctor_id IS DISTINCT FROM OLD.doctor_id
       OR NEW.hospital_id IS DISTINCT FROM OLD.hospital_id THEN
      RAISE EXCEPTION 'Membership doctor and hospital cannot be changed';
    END IF;

    -- A doctor can never approve or reject their own request (even if they hold an admin role)
    IF is_doc_owner AND NOT is_super THEN
      IF NEW.status IN ('active', 'rejected') AND NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'A doctor cannot approve or reject their own hospital request';
      END IF;
      IF NEW.status = 'removed' AND OLD.status IN ('active', 'pending') THEN
        RETURN NEW;
      END IF;
      IF NEW.status = 'pending' AND OLD.status IN ('rejected', 'removed', 'pending') THEN
        NEW.decided_by := NULL;
        NEW.decided_at := NULL;
        NEW.rejection_reason := NULL;
        NEW.requested_at := COALESCE(NEW.requested_at, now());
        RETURN NEW;
      END IF;
      RAISE EXCEPTION 'Doctors can only submit, re-submit, or leave their own membership';
    END IF;

    IF is_super OR (is_hosp_admin AND NOT is_doc_owner) THEN
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Only an admin of this hospital can decide doctor memberships';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_doctor_hospitals_enforce_rules ON public.doctor_hospitals;
CREATE TRIGGER trg_doctor_hospitals_enforce_rules
  BEFORE INSERT OR UPDATE ON public.doctor_hospitals
  FOR EACH ROW EXECUTE FUNCTION public.doctor_hospitals_enforce_rules();

-- Automatically create a PENDING membership when a doctor signs up with a hospital
CREATE OR REPLACE FUNCTION public.doctors_sync_pending_membership()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.hospital_id IS NOT NULL AND NEW.status = 'pending' THEN
    INSERT INTO public.doctor_hospitals (
      doctor_id,
      hospital_id,
      status,
      requested_at
    )
    VALUES (
      NEW.id,
      NEW.hospital_id,
      'pending',
      now()
    )
    ON CONFLICT (doctor_id, hospital_id) DO UPDATE SET
      status = CASE
        WHEN public.doctor_hospitals.status = 'active' THEN 'active'::public.doctor_hospital_status
        ELSE 'pending'::public.doctor_hospital_status
      END,
      requested_at = CASE
        WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.requested_at
        ELSE now()
      END,
      decided_by = CASE
        WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.decided_by
        ELSE NULL
      END,
      decided_at = CASE
        WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.decided_at
        ELSE NULL
      END,
      rejection_reason = CASE
        WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.rejection_reason
        ELSE NULL
      END;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_doctors_sync_pending_membership ON public.doctors;
CREATE TRIGGER trg_doctors_sync_pending_membership
  AFTER INSERT OR UPDATE OF hospital_id, status ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.doctors_sync_pending_membership();

-- Refresh RLS policies on doctor_hospitals & doctors for hospital admins
DROP POLICY IF EXISTS doctor_hospitals_select_authenticated ON public.doctor_hospitals;
CREATE POLICY doctor_hospitals_select_authorized
  ON public.doctor_hospitals FOR SELECT
  TO authenticated
  USING (
    status = 'active'
    OR EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.id = doctor_id AND d.user_id = auth.uid()
    )
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS doctor_hospitals_insert_admin ON public.doctor_hospitals;
CREATE POLICY doctor_hospitals_insert_doctor_or_admin
  ON public.doctor_hospitals FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      status = 'pending'
      AND EXISTS (
        SELECT 1 FROM public.doctors d
        WHERE d.id = doctor_id AND d.user_id = auth.uid()
      )
    )
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

DROP POLICY IF EXISTS doctor_hospitals_update_admin ON public.doctor_hospitals;
CREATE POLICY doctor_hospitals_update_doctor_or_admin
  ON public.doctor_hospitals FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.id = doctor_id AND d.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.doctors d
      WHERE d.id = doctor_id AND d.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

-- Allow hospital admins to read doctor rows for doctors linked to their hospital
DROP POLICY IF EXISTS doctors_select_own_or_super_admin ON public.doctors;
CREATE POLICY doctors_select_authorized
  ON public.doctors FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
    OR EXISTS (
      SELECT 1
      FROM public.doctor_hospitals dh
      WHERE dh.doctor_id = id
        AND public.is_hospital_admin_of(auth.uid(), dh.hospital_id)
    )
  );

-- ============================================================================
-- 4. Internal Notification & Hospital Admin Resolution Helpers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.notify_hospital_admins(
  target_hospital_id uuid,
  notif_type text,
  notif_title text,
  notif_body text,
  notif_link text,
  notif_meta jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  admin_uid uuid;
BEGIN
  IF target_hospital_id IS NULL THEN
    RETURN;
  END IF;

  FOR admin_uid IN
    SELECT DISTINCT uid
    FROM (
      SELECT ha.user_id AS uid
      FROM public.hospital_admins ha
      WHERE ha.hospital_id = target_hospital_id
      UNION
      SELECT p.id AS uid
      FROM public.profiles p
      WHERE p.role = 'hospital_admin'
        AND p.hospital_id = target_hospital_id
    ) admins
  LOOP
    INSERT INTO public.notifications (
      user_id,
      patient_id,
      type,
      title,
      body,
      link,
      metadata
    )
    VALUES (
      admin_uid,
      NULL,
      notif_type,
      notif_title,
      notif_body,
      notif_link,
      COALESCE(notif_meta, '{}'::jsonb)
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_caller_admin_hospital_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RETURN NULL;
  END IF;

  SELECT ha.hospital_id
  INTO hosp_id
  FROM public.hospital_admins ha
  WHERE ha.user_id = caller_uid
  LIMIT 1;

  IF hosp_id IS NULL THEN
    SELECT p.hospital_id
    INTO hosp_id
    FROM public.profiles p
    WHERE p.id = caller_uid
      AND p.role = 'hospital_admin'
    LIMIT 1;
  END IF;

  RETURN hosp_id;
END;
$$;

-- ============================================================================
-- 5. Update Super Admin Doctor Approval:
--    Keep membership PENDING if hospital has >= 1 HospitalAdmin;
--    Fallback to ACTIVE if hospital has no HospitalAdmin (e.g. demo hospitals)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.approve_doctor_application(target_doctor_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  doc_rec public.doctors%ROWTYPE;
  has_hosp_admin boolean := false;
  resulting_membership_status public.doctor_hospital_status := 'active';
  hosp_name text;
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

  IF doc_rec.hospital_id IS NOT NULL THEN
    SELECT name INTO hosp_name
    FROM public.hospitals
    WHERE id = doc_rec.hospital_id;

    SELECT (
      EXISTS (
        SELECT 1
        FROM public.hospital_admins ha
        WHERE ha.hospital_id = doc_rec.hospital_id
      )
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.role = 'hospital_admin'
          AND p.hospital_id = doc_rec.hospital_id
      )
    ) INTO has_hosp_admin;

    IF has_hosp_admin THEN
      resulting_membership_status := 'pending';

      INSERT INTO public.doctor_hospitals (
        doctor_id,
        hospital_id,
        status,
        requested_at,
        decided_by,
        decided_at,
        rejection_reason
      )
      VALUES (
        doc_rec.id,
        doc_rec.hospital_id,
        'pending',
        now(),
        NULL,
        NULL,
        NULL
      )
      ON CONFLICT (doctor_id, hospital_id) DO UPDATE SET
        status = CASE
          WHEN public.doctor_hospitals.status = 'active' THEN 'active'::public.doctor_hospital_status
          ELSE 'pending'::public.doctor_hospital_status
        END,
        requested_at = CASE
          WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.requested_at
          ELSE now()
        END,
        decided_by = CASE
          WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.decided_by
          ELSE NULL
        END,
        decided_at = CASE
          WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.decided_at
          ELSE NULL
        END,
        rejection_reason = CASE
          WHEN public.doctor_hospitals.status = 'active' THEN public.doctor_hospitals.rejection_reason
          ELSE NULL
        END;

      IF doc_rec.user_id IS NOT NULL THEN
        UPDATE public.profiles
        SET role = 'doctor'
        WHERE id = doc_rec.user_id;

        INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
        VALUES (
          doc_rec.user_id,
          'doctor_verified_waiting_hospital',
          'Credentials verified — waiting for hospital confirmation',
          format(
            'Your medical registration is verified. %s will review your request to join their hospital team.',
            COALESCE(hosp_name, 'Your selected hospital')
          ),
          '/doctor/hospitals',
          jsonb_build_object(
            'doctor_id', doc_rec.id,
            'hospital_id', doc_rec.hospital_id
          )
        );
      END IF;

      PERFORM public.notify_hospital_admins(
        doc_rec.hospital_id,
        'doctor_join_request',
        'Verified doctor requested to join',
        format('%s (%s) is verified and waiting for your hospital approval.', doc_rec.display_name, doc_rec.specialty),
        '/hospital/requests',
        jsonb_build_object(
          'doctor_id', doc_rec.id,
          'hospital_id', doc_rec.hospital_id
        )
      );
    ELSE
      resulting_membership_status := 'active';

      INSERT INTO public.doctor_hospitals (
        doctor_id,
        hospital_id,
        status,
        requested_at,
        decided_by,
        decided_at,
        rejection_reason
      )
      VALUES (
        doc_rec.id,
        doc_rec.hospital_id,
        'active',
        now(),
        auth.uid(),
        now(),
        NULL
      )
      ON CONFLICT (doctor_id, hospital_id) DO UPDATE SET
        status = 'active',
        decided_by = auth.uid(),
        decided_at = now(),
        rejection_reason = NULL;

      IF doc_rec.user_id IS NOT NULL THEN
        UPDATE public.profiles
        SET role = 'doctor',
            hospital_id = doc_rec.hospital_id
        WHERE id = doc_rec.user_id;

        INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
        VALUES (
          doc_rec.user_id,
          'doctor_verified_active',
          'Doctor account verified',
          format(
            'Your credentials are verified and you are active at %s.',
            COALESCE(hosp_name, 'your selected hospital')
          ),
          '/doctor/hospitals',
          jsonb_build_object(
            'doctor_id', doc_rec.id,
            'hospital_id', doc_rec.hospital_id
          )
        );
      END IF;
    END IF;
  ELSE
    IF doc_rec.user_id IS NOT NULL THEN
      UPDATE public.profiles
      SET role = 'doctor'
      WHERE id = doc_rec.user_id;
    END IF;
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'doctor_approved',
    jsonb_build_object(
      'doctor_id', doc_rec.id,
      'applicant_user_id', doc_rec.user_id,
      'registration_no', doc_rec.registration_no,
      'hospital_id', doc_rec.hospital_id,
      'membership_status', resulting_membership_status::text
    )
  );
END;
$$;

-- ============================================================================
-- 6. Doctor Hospital Membership RPCs
--    - POST request_doctor_hospital_membership (verified MFA doctor)
--    - GET  get_doctor_hospital_memberships
--    - POST leave_doctor_hospital_membership
-- ============================================================================

CREATE OR REPLACE FUNCTION public.request_doctor_hospital_membership(
  target_hospital_id uuid,
  input_message text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  doc_rec public.doctors%ROWTYPE;
  hosp_rec public.hospitals%ROWTYPE;
  existing_rec public.doctor_hospitals%ROWTYPE;
  has_hosp_admin boolean := false;
  clean_message text := NULLIF(trim(COALESCE(input_message, '')), '');
  result_id uuid;
  target_status public.doctor_hospital_status := 'pending';
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  SELECT * INTO doc_rec
  FROM public.doctors
  WHERE user_id = caller_uid;

  IF NOT FOUND OR doc_rec.status <> 'verified' THEN
    RAISE EXCEPTION 'Only verified doctors can request to join a hospital';
  END IF;

  IF target_hospital_id IS NULL THEN
    RAISE EXCEPTION 'Hospital selection is required';
  END IF;

  SELECT * INTO hosp_rec
  FROM public.hospitals
  WHERE id = target_hospital_id
    AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active hospital not found';
  END IF;

  SELECT * INTO existing_rec
  FROM public.doctor_hospitals
  WHERE doctor_id = doc_rec.id
    AND hospital_id = target_hospital_id;

  IF FOUND THEN
    IF existing_rec.status = 'pending' THEN
      RAISE EXCEPTION 'You already have a waiting request for this hospital';
    END IF;
    IF existing_rec.status = 'active' THEN
      RAISE EXCEPTION 'You are already approved at this hospital';
    END IF;
  END IF;

  SELECT (
    EXISTS (
      SELECT 1 FROM public.hospital_admins ha WHERE ha.hospital_id = target_hospital_id
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.role = 'hospital_admin' AND p.hospital_id = target_hospital_id
    )
  ) INTO has_hosp_admin;

  IF has_hosp_admin THEN
    target_status := 'pending';
  ELSE
    target_status := 'active';
  END IF;

  IF FOUND THEN
    UPDATE public.doctor_hospitals
    SET status = target_status,
        requested_at = now(),
        message = clean_message,
        decided_by = CASE WHEN target_status = 'active' THEN caller_uid ELSE NULL END,
        decided_at = CASE WHEN target_status = 'active' THEN now() ELSE NULL END,
        rejection_reason = NULL
    WHERE id = existing_rec.id
    RETURNING id INTO result_id;
  ELSE
    INSERT INTO public.doctor_hospitals (
      doctor_id,
      hospital_id,
      status,
      requested_at,
      message,
      decided_by,
      decided_at
    )
    VALUES (
      doc_rec.id,
      target_hospital_id,
      target_status,
      now(),
      clean_message,
      CASE WHEN target_status = 'active' THEN caller_uid ELSE NULL END,
      CASE WHEN target_status = 'active' THEN now() ELSE NULL END
    )
    RETURNING id INTO result_id;
  END IF;

  IF target_status = 'pending' THEN
    PERFORM public.notify_hospital_admins(
      target_hospital_id,
      'doctor_join_request',
      'New doctor join request',
      format('%s (%s) requested to join %s.', doc_rec.display_name, doc_rec.specialty, hosp_rec.name),
      '/hospital/requests',
      jsonb_build_object(
        'membership_id', result_id,
        'doctor_id', doc_rec.id,
        'hospital_id', target_hospital_id
      )
    );
  ELSE
    UPDATE public.profiles
    SET hospital_id = COALESCE(hospital_id, target_hospital_id)
    WHERE id = caller_uid;
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'doctor_hospital_requested',
    jsonb_build_object(
      'membership_id', result_id,
      'doctor_id', doc_rec.id,
      'hospital_id', target_hospital_id,
      'status', target_status::text
    )
  );

  RETURN result_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_doctor_hospital_memberships()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  doc_rec public.doctors%ROWTYPE;
  rows_json jsonb;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO doc_rec
  FROM public.doctors
  WHERE user_id = caller_uid;

  IF NOT FOUND THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', dh.id,
        'doctor_id', dh.doctor_id,
        'hospital_id', dh.hospital_id,
        'status', dh.status::text,
        'requested_at', dh.requested_at,
        'message', dh.message,
        'decided_by', dh.decided_by,
        'decided_at', dh.decided_at,
        'rejection_reason', dh.rejection_reason,
        'hospital_name', h.name,
        'hospital_area', h.area,
        'hospital_city', h.city,
        'hospital_state', h.state
      )
      ORDER BY
        CASE dh.status
          WHEN 'active' THEN 1
          WHEN 'pending' THEN 2
          WHEN 'rejected' THEN 3
          ELSE 4
        END,
        dh.requested_at DESC
    ),
    '[]'::jsonb
  )
  INTO rows_json
  FROM public.doctor_hospitals dh
  JOIN public.hospitals h ON h.id = dh.hospital_id
  WHERE dh.doctor_id = doc_rec.id;

  RETURN rows_json;
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_doctor_hospital_membership(
  target_membership_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  doc_rec public.doctors%ROWTYPE;
  mem_rec public.doctor_hospitals%ROWTYPE;
  hosp_name text;
  fallback_hospital_id uuid;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  SELECT * INTO doc_rec
  FROM public.doctors
  WHERE user_id = caller_uid;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor profile not found';
  END IF;

  SELECT * INTO mem_rec
  FROM public.doctor_hospitals
  WHERE id = target_membership_id
    AND doctor_id = doc_rec.id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hospital membership not found';
  END IF;

  UPDATE public.doctor_hospitals
  SET status = 'removed',
      decided_by = caller_uid,
      decided_at = now(),
      rejection_reason = 'Left by doctor'
  WHERE id = mem_rec.id;

  SELECT dh.hospital_id INTO fallback_hospital_id
  FROM public.doctor_hospitals dh
  WHERE dh.doctor_id = doc_rec.id
    AND dh.status = 'active'
  ORDER BY dh.decided_at DESC NULLS LAST, dh.requested_at DESC
  LIMIT 1;

  UPDATE public.profiles
  SET hospital_id = fallback_hospital_id
  WHERE id = caller_uid
    AND hospital_id = mem_rec.hospital_id;

  SELECT name INTO hosp_name FROM public.hospitals WHERE id = mem_rec.hospital_id;

  PERFORM public.notify_hospital_admins(
    mem_rec.hospital_id,
    'doctor_left_hospital',
    'Doctor left hospital',
    format('%s left %s.', doc_rec.display_name, COALESCE(hosp_name, 'your hospital')),
    '/hospital/doctors',
    jsonb_build_object(
      'membership_id', mem_rec.id,
      'doctor_id', doc_rec.id,
      'hospital_id', mem_rec.hospital_id
    )
  );

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'doctor_hospital_left',
    jsonb_build_object(
      'membership_id', mem_rec.id,
      'doctor_id', doc_rec.id,
      'hospital_id', mem_rec.hospital_id
    )
  );
END;
$$;

-- ============================================================================
-- 7. Hospital Admin Portal RPCs (strictly scoped to caller's own hospital)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_hospital_admin_dashboard()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
  hosp_rec public.hospitals%ROWTYPE;
  waiting_doctors int := 0;
  waiting_nurses int := 0;
  active_doctors int := 0;
  active_nurses int := 0;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can open the hospital dashboard';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  hosp_id := public.get_caller_admin_hospital_id();
  IF hosp_id IS NULL THEN
    RAISE EXCEPTION 'No hospital linked to this Hospital Admin account';
  END IF;

  SELECT * INTO hosp_rec FROM public.hospitals WHERE id = hosp_id;

  SELECT count(*)::int INTO waiting_doctors
  FROM public.doctor_hospitals dh
  JOIN public.doctors d ON d.id = dh.doctor_id
  WHERE dh.hospital_id = hosp_id
    AND dh.status = 'pending'
    AND d.status = 'verified';

  SELECT count(*)::int INTO waiting_nurses
  FROM public.nurses n
  WHERE n.hospital_id = hosp_id
    AND n.status = 'pending';

  SELECT count(*)::int INTO active_doctors
  FROM public.doctor_hospitals dh
  JOIN public.doctors d ON d.id = dh.doctor_id
  WHERE dh.hospital_id = hosp_id
    AND dh.status = 'active'
    AND d.status = 'verified';

  SELECT count(*)::int INTO active_nurses
  FROM public.nurses n
  WHERE n.hospital_id = hosp_id
    AND n.status = 'verified';

  RETURN jsonb_build_object(
    'hospital', jsonb_build_object(
      'id', hosp_rec.id,
      'name', hosp_rec.name,
      'area', hosp_rec.area,
      'city', hosp_rec.city,
      'state', hosp_rec.state,
      'address', hosp_rec.address,
      'phone', hosp_rec.phone,
      'registration_no', hosp_rec.registration_no
    ),
    'waiting_doctor_requests', waiting_doctors,
    'waiting_nurse_requests', waiting_nurses,
    'active_doctors_count', active_doctors,
    'active_nurses_count', active_nurses
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_hospital_doctor_requests()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
  rows_json jsonb;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can view hospital doctor requests';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  hosp_id := public.get_caller_admin_hospital_id();
  IF hosp_id IS NULL THEN
    RAISE EXCEPTION 'No hospital linked to this Hospital Admin account';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', dh.id,
        'doctor_id', dh.doctor_id,
        'hospital_id', dh.hospital_id,
        'status', dh.status::text,
        'requested_at', dh.requested_at,
        'message', dh.message,
        'decided_at', dh.decided_at,
        'rejection_reason', dh.rejection_reason,
        'doctor_name', d.display_name,
        'specialty', d.specialty,
        'registration_no', d.registration_no,
        'council', d.council,
        'doctor_status', d.status::text,
        'doctor_user_id', d.user_id
      )
      ORDER BY dh.requested_at DESC
    ),
    '[]'::jsonb
  )
  INTO rows_json
  FROM public.doctor_hospitals dh
  JOIN public.doctors d ON d.id = dh.doctor_id
  WHERE dh.hospital_id = hosp_id
    AND dh.status = 'pending'
    AND d.status = 'verified';

  RETURN rows_json;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_hospital_doctor_request(
  target_membership_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  mem_rec public.doctor_hospitals%ROWTYPE;
  doc_rec public.doctors%ROWTYPE;
  hosp_name text;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can approve doctor requests';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  SELECT * INTO mem_rec FROM public.doctor_hospitals WHERE id = target_membership_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor join request not found';
  END IF;

  IF NOT public.is_hospital_admin_of(caller_uid, mem_rec.hospital_id) THEN
    RAISE EXCEPTION 'You can only manage doctor requests for your own hospital';
  END IF;

  SELECT * INTO doc_rec FROM public.doctors WHERE id = mem_rec.doctor_id;
  IF NOT FOUND OR doc_rec.status <> 'verified' THEN
    RAISE EXCEPTION 'Doctor credentials must be verified by UniCase before joining';
  END IF;

  IF doc_rec.user_id IS NOT NULL AND doc_rec.user_id = caller_uid THEN
    RAISE EXCEPTION 'A doctor cannot approve their own hospital request';
  END IF;

  UPDATE public.doctor_hospitals
  SET status = 'active',
      decided_by = caller_uid,
      decided_at = now(),
      rejection_reason = NULL
  WHERE id = mem_rec.id;

  IF doc_rec.user_id IS NOT NULL THEN
    UPDATE public.profiles
    SET hospital_id = COALESCE(hospital_id, mem_rec.hospital_id)
    WHERE id = doc_rec.user_id;

    SELECT name INTO hosp_name FROM public.hospitals WHERE id = mem_rec.hospital_id;

    INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
    VALUES (
      doc_rec.user_id,
      'doctor_hospital_approved',
      'Hospital approved your membership',
      format('You are now approved to practice under %s in UniCase.', COALESCE(hosp_name, 'this hospital')),
      '/doctor/hospitals',
      jsonb_build_object(
        'membership_id', mem_rec.id,
        'doctor_id', doc_rec.id,
        'hospital_id', mem_rec.hospital_id
      )
    );
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_doctor_approved',
    jsonb_build_object(
      'membership_id', mem_rec.id,
      'doctor_id', doc_rec.id,
      'doctor_user_id', doc_rec.user_id,
      'hospital_id', mem_rec.hospital_id
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_hospital_doctor_request(
  target_membership_id uuid,
  reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  mem_rec public.doctor_hospitals%ROWTYPE;
  doc_rec public.doctors%ROWTYPE;
  clean_reason text := trim(COALESCE(reason, ''));
  hosp_name text;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can reject doctor requests';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;
  IF char_length(clean_reason) < 3 THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  SELECT * INTO mem_rec FROM public.doctor_hospitals WHERE id = target_membership_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor join request not found';
  END IF;

  IF NOT public.is_hospital_admin_of(caller_uid, mem_rec.hospital_id) THEN
    RAISE EXCEPTION 'You can only manage doctor requests for your own hospital';
  END IF;

  SELECT * INTO doc_rec FROM public.doctors WHERE id = mem_rec.doctor_id;
  IF doc_rec.user_id IS NOT NULL AND doc_rec.user_id = caller_uid THEN
    RAISE EXCEPTION 'A doctor cannot reject their own hospital request';
  END IF;

  UPDATE public.doctor_hospitals
  SET status = 'rejected',
      decided_by = caller_uid,
      decided_at = now(),
      rejection_reason = clean_reason
  WHERE id = mem_rec.id;

  IF doc_rec.user_id IS NOT NULL THEN
    SELECT name INTO hosp_name FROM public.hospitals WHERE id = mem_rec.hospital_id;

    INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
    VALUES (
      doc_rec.user_id,
      'doctor_hospital_rejected',
      'Hospital request not approved',
      format('%s did not approve your request. Reason: %s', COALESCE(hosp_name, 'The hospital'), clean_reason),
      '/doctor/hospitals',
      jsonb_build_object(
        'membership_id', mem_rec.id,
        'doctor_id', doc_rec.id,
        'hospital_id', mem_rec.hospital_id,
        'reason', clean_reason
      )
    );
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_doctor_rejected',
    jsonb_build_object(
      'membership_id', mem_rec.id,
      'doctor_id', doc_rec.id,
      'doctor_user_id', doc_rec.user_id,
      'hospital_id', mem_rec.hospital_id,
      'reason', clean_reason
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_hospital_doctors()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
  rows_json jsonb;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can view hospital doctors';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  hosp_id := public.get_caller_admin_hospital_id();
  IF hosp_id IS NULL THEN
    RAISE EXCEPTION 'No hospital linked to this Hospital Admin account';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', dh.id,
        'doctor_id', dh.doctor_id,
        'hospital_id', dh.hospital_id,
        'status', dh.status::text,
        'requested_at', dh.requested_at,
        'decided_at', dh.decided_at,
        'doctor_name', d.display_name,
        'specialty', d.specialty,
        'registration_no', d.registration_no,
        'council', d.council,
        'doctor_user_id', d.user_id
      )
      ORDER BY d.display_name
    ),
    '[]'::jsonb
  )
  INTO rows_json
  FROM public.doctor_hospitals dh
  JOIN public.doctors d ON d.id = dh.doctor_id
  WHERE dh.hospital_id = hosp_id
    AND dh.status = 'active'
    AND d.status = 'verified';

  RETURN rows_json;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_hospital_doctor(
  target_membership_id uuid,
  reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  mem_rec public.doctor_hospitals%ROWTYPE;
  doc_rec public.doctors%ROWTYPE;
  clean_reason text := trim(COALESCE(reason, ''));
  hosp_name text;
  fallback_hospital_id uuid;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can remove hospital doctors';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;
  IF char_length(clean_reason) < 3 THEN
    RAISE EXCEPTION 'A reason is required when removing a doctor';
  END IF;

  SELECT * INTO mem_rec FROM public.doctor_hospitals WHERE id = target_membership_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor membership not found';
  END IF;

  IF NOT public.is_hospital_admin_of(caller_uid, mem_rec.hospital_id) THEN
    RAISE EXCEPTION 'You can only manage doctors for your own hospital';
  END IF;

  SELECT * INTO doc_rec FROM public.doctors WHERE id = mem_rec.doctor_id;

  -- Remove hospital membership only; doctor stays verified and existing personal access_grants stay untouched
  UPDATE public.doctor_hospitals
  SET status = 'removed',
      decided_by = caller_uid,
      decided_at = now(),
      rejection_reason = clean_reason
  WHERE id = mem_rec.id;

  IF doc_rec.user_id IS NOT NULL THEN
    SELECT dh.hospital_id INTO fallback_hospital_id
    FROM public.doctor_hospitals dh
    WHERE dh.doctor_id = doc_rec.id
      AND dh.status = 'active'
    ORDER BY dh.decided_at DESC NULLS LAST, dh.requested_at DESC
    LIMIT 1;

    UPDATE public.profiles
    SET hospital_id = fallback_hospital_id
    WHERE id = doc_rec.user_id
      AND hospital_id = mem_rec.hospital_id;

    SELECT name INTO hosp_name FROM public.hospitals WHERE id = mem_rec.hospital_id;

    INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
    VALUES (
      doc_rec.user_id,
      'doctor_hospital_removed',
      'Removed from hospital directory',
      format(
        'You were removed from %s. Reason: %s. You can still view patients who have an active personal share with you.',
        COALESCE(hosp_name, 'the hospital'),
        clean_reason
      ),
      '/doctor/hospitals',
      jsonb_build_object(
        'membership_id', mem_rec.id,
        'doctor_id', doc_rec.id,
        'hospital_id', mem_rec.hospital_id,
        'reason', clean_reason
      )
    );
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_doctor_removed',
    jsonb_build_object(
      'membership_id', mem_rec.id,
      'doctor_id', doc_rec.id,
      'doctor_user_id', doc_rec.user_id,
      'hospital_id', mem_rec.hospital_id,
      'reason', clean_reason
    )
  );
END;
$$;

-- ============================================================================
-- 8. Hospital Admin Nurse RPCs (requests, active nurses, approve, reject, remove)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_hospital_nurse_requests()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
  rows_json jsonb;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can view nurse requests';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  hosp_id := public.get_caller_admin_hospital_id();
  IF hosp_id IS NULL THEN
    RAISE EXCEPTION 'No hospital linked to this Hospital Admin account';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'user_id', n.user_id,
        'hospital_id', n.hospital_id,
        'status', n.status::text,
        'full_name', n.full_name,
        'registration_no', n.registration_no,
        'official_email', n.official_email,
        'phone', n.phone,
        'id_document_path', n.id_document_path,
        'certificate_path', n.certificate_path,
        'created_at', n.created_at
      )
      ORDER BY n.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO rows_json
  FROM public.nurses n
  WHERE n.hospital_id = hosp_id
    AND n.status = 'pending';

  RETURN rows_json;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_hospital_nurses()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
  rows_json jsonb;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can view hospital nurses';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  hosp_id := public.get_caller_admin_hospital_id();
  IF hosp_id IS NULL THEN
    RAISE EXCEPTION 'No hospital linked to this Hospital Admin account';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'user_id', n.user_id,
        'hospital_id', n.hospital_id,
        'status', n.status::text,
        'full_name', n.full_name,
        'registration_no', n.registration_no,
        'official_email', n.official_email,
        'phone', n.phone,
        'verified_at', n.verified_at,
        'created_at', n.created_at
      )
      ORDER BY n.full_name
    ),
    '[]'::jsonb
  )
  INTO rows_json
  FROM public.nurses n
  WHERE n.hospital_id = hosp_id
    AND n.status = 'verified';

  RETURN rows_json;
END;
$$;

-- Keep approve_nurse_application / reject_nurse_application updated with notifications + non-self check
CREATE OR REPLACE FUNCTION public.approve_nurse_application(target_nurse_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  nurse_rec public.nurses%ROWTYPE;
  hosp_name text;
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

  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  IF nurse_rec.user_id = auth.uid() THEN
    RAISE EXCEPTION 'An applicant cannot approve their own nurse request';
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

  SELECT name INTO hosp_name FROM public.hospitals WHERE id = nurse_rec.hospital_id;

  INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
  VALUES (
    nurse_rec.user_id,
    'nurse_application_approved',
    'Nurse application approved',
    format('You are now verified as a nurse at %s.', COALESCE(hosp_name, 'your hospital')),
    '/nurse',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'hospital_id', nurse_rec.hospital_id
    )
  );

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

CREATE OR REPLACE FUNCTION public.reject_nurse_application(target_nurse_id uuid, reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  nurse_rec public.nurses%ROWTYPE;
  clean_reason text;
  hosp_name text;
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

  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  IF nurse_rec.user_id = auth.uid() THEN
    RAISE EXCEPTION 'An applicant cannot reject their own nurse request';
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

  SELECT name INTO hosp_name FROM public.hospitals WHERE id = nurse_rec.hospital_id;

  INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
  VALUES (
    nurse_rec.user_id,
    'nurse_application_rejected',
    'Nurse application not approved',
    format('%s did not approve your nurse application. Reason: %s', COALESCE(hosp_name, 'The hospital'), clean_reason),
    '/nurse/apply',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'hospital_id', nurse_rec.hospital_id,
      'reason', clean_reason
    )
  );

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'nurse_rejected',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'applicant_user_id', nurse_rec.user_id,
      'hospital_id', nurse_rec.hospital_id,
      'reason', clean_reason
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_hospital_nurse(
  target_nurse_id uuid,
  reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  nurse_rec public.nurses%ROWTYPE;
  clean_reason text := trim(COALESCE(reason, ''));
  hosp_name text;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can remove hospital nurses';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;
  IF char_length(clean_reason) < 3 THEN
    RAISE EXCEPTION 'A reason is required when removing a nurse';
  END IF;

  SELECT * INTO nurse_rec FROM public.nurses WHERE id = target_nurse_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nurse record not found';
  END IF;

  IF NOT public.is_hospital_admin_of(caller_uid, nurse_rec.hospital_id) THEN
    RAISE EXCEPTION 'You can only manage nurses for your own hospital';
  END IF;

  UPDATE public.nurses
  SET status = 'removed'::public.staff_application_status,
      rejection_reason = clean_reason,
      verified_by = caller_uid,
      verified_at = now()
  WHERE id = nurse_rec.id;

  UPDATE public.profiles
  SET hospital_id = NULL
  WHERE id = nurse_rec.user_id
    AND hospital_id = nurse_rec.hospital_id;

  SELECT name INTO hosp_name FROM public.hospitals WHERE id = nurse_rec.hospital_id;

  INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
  VALUES (
    nurse_rec.user_id,
    'hospital_nurse_removed',
    'Removed from hospital nurse team',
    format('You were removed from %s. Reason: %s', COALESCE(hosp_name, 'the hospital'), clean_reason),
    '/nurse/apply',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'hospital_id', nurse_rec.hospital_id,
      'reason', clean_reason
    )
  );

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_nurse_removed',
    jsonb_build_object(
      'nurse_id', nurse_rec.id,
      'nurse_user_id', nurse_rec.user_id,
      'hospital_id', nurse_rec.hospital_id,
      'reason', clean_reason
    )
  );
END;
$$;

-- ============================================================================
-- 9. Hospital Admin Details Update RPC (name, area, phone, address)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_hospital_details(
  input_name text,
  input_area text DEFAULT NULL,
  input_phone text DEFAULT NULL,
  input_address text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  hosp_id uuid;
  clean_name text := trim(COALESCE(input_name, ''));
  clean_area text := NULLIF(trim(COALESCE(input_area, '')), '');
  clean_phone text := NULLIF(trim(COALESCE(input_phone, '')), '');
  clean_address text := NULLIF(trim(COALESCE(input_address, '')), '');
  updated_hosp public.hospitals%ROWTYPE;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'hospital_admin') THEN
    RAISE EXCEPTION 'Only a Hospital Admin can update hospital details';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (MFA) is required';
  END IF;

  hosp_id := public.get_caller_admin_hospital_id();
  IF hosp_id IS NULL THEN
    RAISE EXCEPTION 'No hospital linked to this Hospital Admin account';
  END IF;

  IF char_length(clean_name) < 2 OR char_length(clean_name) > 160 THEN
    RAISE EXCEPTION 'Hospital name must be between 2 and 160 characters';
  END IF;

  UPDATE public.hospitals
  SET name = clean_name,
      area = clean_area,
      phone = clean_phone,
      address = clean_address
  WHERE id = hosp_id
  RETURNING * INTO updated_hosp;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_details_updated',
    jsonb_build_object(
      'hospital_id', hosp_id,
      'name', updated_hosp.name,
      'area', updated_hosp.area,
      'phone', updated_hosp.phone
    )
  );

  RETURN jsonb_build_object(
    'id', updated_hosp.id,
    'name', updated_hosp.name,
    'area', updated_hosp.area,
    'city', updated_hosp.city,
    'state', updated_hosp.state,
    'address', updated_hosp.address,
    'phone', updated_hosp.phone,
    'registration_no', updated_hosp.registration_no
  );
END;
$$;

-- ============================================================================
-- 10. Function & Table Privileges (Least-Privilege Consistent with Migration 12)
-- ============================================================================

REVOKE ALL ON TABLE public.doctor_hospitals FROM PUBLIC, anon, authenticated;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE public.doctor_hospitals FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.doctor_hospitals TO authenticated;
GRANT ALL ON TABLE public.doctor_hospitals TO service_role;

-- Internal helpers stay locked down
REVOKE ALL ON FUNCTION public.doctor_hospitals_enforce_rules() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.doctors_sync_pending_membership() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_hospital_admins(uuid, text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_caller_admin_hospital_id() FROM PUBLIC, anon, authenticated;

-- Authenticated-only RPCs
REVOKE ALL ON FUNCTION public.request_doctor_hospital_membership(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_doctor_hospital_membership(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_doctor_hospital_memberships() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_doctor_hospital_memberships() TO authenticated;

REVOKE ALL ON FUNCTION public.leave_doctor_hospital_membership(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leave_doctor_hospital_membership(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_hospital_admin_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_hospital_admin_dashboard() TO authenticated;

REVOKE ALL ON FUNCTION public.get_hospital_doctor_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_hospital_doctor_requests() TO authenticated;

REVOKE ALL ON FUNCTION public.approve_hospital_doctor_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_hospital_doctor_request(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.reject_hospital_doctor_request(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_hospital_doctor_request(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_hospital_doctors() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_hospital_doctors() TO authenticated;

REVOKE ALL ON FUNCTION public.remove_hospital_doctor(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_hospital_doctor(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_hospital_nurse_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_hospital_nurse_requests() TO authenticated;

REVOKE ALL ON FUNCTION public.get_hospital_nurses() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_hospital_nurses() TO authenticated;

REVOKE ALL ON FUNCTION public.remove_hospital_nurse(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_hospital_nurse(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.update_hospital_details(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_hospital_details(text, text, text, text) TO authenticated;
