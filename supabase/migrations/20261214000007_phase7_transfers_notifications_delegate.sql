-- ============================================================================
-- UniCase Phase 7 Migration:
--   - Hospital Transfers (transfer_requests) + RLS (no access until approved)
--   - Notifications (notifications) + RLS + automatic triggers
--   - Emergency Helper (emergency_helpers, OFF by default) + delegate audit
--   - 7-day expiry check on read + optional pg_cron hourly cleanup
-- ============================================================================

-- ============================================================================
-- 1. Emergency Helpers Table (OFF by default, at most 1 per patient)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.emergency_helpers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL UNIQUE REFERENCES public.patients(id) ON DELETE RESTRICT,
  helper_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  helper_name text NOT NULL CHECK (char_length(trim(helper_name)) BETWEEN 1 AND 160),
  helper_email text,
  relation text NOT NULL DEFAULT 'Family member',
  is_enabled boolean NOT NULL DEFAULT false,
  opted_in_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  opted_in_at timestamptz,
  disabled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_emergency_helpers_patient_id
  ON public.emergency_helpers(patient_id);
CREATE INDEX IF NOT EXISTS idx_emergency_helpers_helper_user_id
  ON public.emergency_helpers(helper_user_id);
CREATE INDEX IF NOT EXISTS idx_emergency_helpers_opted_in_by
  ON public.emergency_helpers(opted_in_by);

DROP TRIGGER IF EXISTS trg_emergency_helpers_updated_at ON public.emergency_helpers;
CREATE TRIGGER trg_emergency_helpers_updated_at
  BEFORE UPDATE ON public.emergency_helpers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper functions (SECURITY DEFINER, non-recursive)
CREATE OR REPLACE FUNCTION public.is_guardian_approver(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.guardian_links gl
    JOIN public.patients p ON p.id = gl.patient_id
    WHERE gl.patient_id = target_patient_id
      AND gl.guardian_user_id = auth.uid()
      AND gl.status = 'approved'
      AND gl.can_approve_access = true
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_emergency_helper_of(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.emergency_helpers eh
    JOIN public.patients p ON p.id = eh.patient_id
    WHERE eh.patient_id = target_patient_id
      AND eh.helper_user_id = auth.uid()
      AND eh.is_enabled = true
      AND p.is_active = true
  );
$$;

-- Update can_approve_patient_consent() to allow patient owner, authorized guardian,
-- OR an explicitly opted-in active Emergency Helper.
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
        OR public.is_guardian_approver(target_patient_id)
        OR public.is_emergency_helper_of(target_patient_id)
      )
  );
$$;

-- Enforce that only the patient owner can create/update/disable an emergency helper,
-- and never set themselves as their own helper.
CREATE OR REPLACE FUNCTION public.emergency_helpers_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  owner_uid uuid;
BEGIN
  SELECT p.owner_user_id INTO owner_uid
  FROM public.patients p
  WHERE p.id = NEW.patient_id
    AND p.is_active = true;

  IF owner_uid IS NULL THEN
    RAISE EXCEPTION 'Active patient record not found';
  END IF;

  IF auth.uid() IS NOT NULL AND owner_uid <> auth.uid() THEN
    RAISE EXCEPTION 'Only the patient card owner can configure an Emergency Helper';
  END IF;

  IF NEW.helper_user_id = owner_uid THEN
    RAISE EXCEPTION 'Choose another trusted person as your Emergency Helper';
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.opted_in_by := COALESCE(auth.uid(), NEW.opted_in_by);
    IF NEW.is_enabled = true THEN
      NEW.opted_in_at := COALESCE(NEW.opted_in_at, now());
      NEW.disabled_at := NULL;
    ELSE
      NEW.disabled_at := COALESCE(NEW.disabled_at, now());
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.patient_id IS DISTINCT FROM OLD.patient_id THEN
      RAISE EXCEPTION 'Cannot reassign Emergency Helper to another card';
    END IF;
    IF NEW.is_enabled = true AND (OLD.is_enabled = false OR NEW.helper_user_id IS DISTINCT FROM OLD.helper_user_id) THEN
      NEW.opted_in_at := now();
      NEW.disabled_at := NULL;
    ELSIF NEW.is_enabled = false AND OLD.is_enabled = true THEN
      NEW.disabled_at := now();
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_emergency_helpers_enforce ON public.emergency_helpers;
CREATE TRIGGER trg_emergency_helpers_enforce
  BEFORE INSERT OR UPDATE ON public.emergency_helpers
  FOR EACH ROW EXECUTE FUNCTION public.emergency_helpers_enforce_rules();

ALTER TABLE public.emergency_helpers ENABLE ROW LEVEL SECURITY;

CREATE POLICY emergency_helpers_select_owner_or_helper
  ON public.emergency_helpers FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR helper_user_id = auth.uid()
  );

CREATE POLICY emergency_helpers_insert_owner
  ON public.emergency_helpers FOR INSERT
  TO authenticated
  WITH CHECK (public.is_patient_owner(patient_id));

CREATE POLICY emergency_helpers_update_owner
  ON public.emergency_helpers FOR UPDATE
  TO authenticated
  USING (public.is_patient_owner(patient_id))
  WITH CHECK (public.is_patient_owner(patient_id));

CREATE POLICY emergency_helpers_delete_owner
  ON public.emergency_helpers FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- Allow an active Emergency Helper to read pending access requests and basic patient card
-- identity (name + universal_id) ONLY to answer requests on the patient's behalf.
-- Note: Emergency Helpers still CANNOT read medical_files, vitals, visits, or clinical_notes.
CREATE POLICY patients_select_emergency_helper
  ON public.patients FOR SELECT
  TO authenticated
  USING (public.is_emergency_helper_of(id));

DROP POLICY IF EXISTS access_requests_select_parties ON public.access_requests;
CREATE POLICY access_requests_select_parties
  ON public.access_requests FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.is_emergency_helper_of(patient_id)
    OR (
      requester_user_id = auth.uid()
      AND public.is_aal2()
      AND (public.is_verified_doctor(auth.uid()) OR public.is_verified_nurse(auth.uid()))
    )
  );

-- Track delegate / emergency helper approvals directly on access_grants
ALTER TABLE public.access_grants
  ADD COLUMN IF NOT EXISTS granted_via_emergency_helper boolean NOT NULL DEFAULT false;

-- Safe helper lookup by email for the patient (rate-limited, returns no PII beyond full_name)
CREATE OR REPLACE FUNCTION public.lookup_emergency_helper_candidate(candidate_email text)
RETURNS TABLE (
  user_id uuid,
  full_name text,
  role public.user_role
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  clean_email text;
  recent_lookups int;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT count(*) INTO recent_lookups
  FROM public.audit_logs
  WHERE user_id = auth.uid()
    AND action = 'emergency_helper_lookup'
    AND created_at >= (now() - interval '5 minutes');

  IF recent_lookups >= 10 THEN
    RAISE EXCEPTION 'Too many helper lookups. Please wait a few minutes.';
  END IF;

  clean_email := lower(trim(COALESCE(candidate_email, '')));
  IF clean_email = '' OR position('@' IN clean_email) = 0 THEN
    RETURN;
  END IF;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    auth.uid(),
    'emergency_helper_lookup',
    jsonb_build_object('email_domain', split_part(clean_email, '@', 2))
  );

  RETURN QUERY
  SELECT p.id, COALESCE(NULLIF(trim(p.full_name), ''), 'Family Member'), p.role
  FROM auth.users u
  JOIN public.profiles p ON p.id = u.id
  WHERE lower(u.email) = clean_email
    AND u.id <> auth.uid()
    AND p.role IN ('patient', 'guardian')
  LIMIT 1;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_emergency_helper_candidate(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lookup_emergency_helper_candidate(text) TO authenticated;

-- ============================================================================
-- 2. Transfer Requests Table + RLS + Integrity Triggers
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.transfer_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  requesting_doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  requesting_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE DEFAULT auth.uid(),
  to_hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  from_hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  from_doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  from_doctor_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 1000),
  status public.access_request_status NOT NULL DEFAULT 'pending',
  summary_text text,
  summary_added_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  summary_added_at timestamptz,
  approved_grant_id uuid REFERENCES public.access_grants(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_via_emergency_helper boolean NOT NULL DEFAULT false,
  responded_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transfer_requests_patient_id
  ON public.transfer_requests(patient_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_requesting_doctor_id
  ON public.transfer_requests(requesting_doctor_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_requesting_user_id
  ON public.transfer_requests(requesting_user_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_to_hospital_id
  ON public.transfer_requests(to_hospital_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_from_hospital_id
  ON public.transfer_requests(from_hospital_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_from_doctor_id
  ON public.transfer_requests(from_doctor_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_from_doctor_user_id
  ON public.transfer_requests(from_doctor_user_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_summary_added_by
  ON public.transfer_requests(summary_added_by);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_approved_grant_id
  ON public.transfer_requests(approved_grant_id);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_approved_by
  ON public.transfer_requests(approved_by);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_status
  ON public.transfer_requests(status);
CREATE INDEX IF NOT EXISTS idx_transfer_requests_expires_at
  ON public.transfer_requests(expires_at);

DROP TRIGGER IF EXISTS trg_transfer_requests_updated_at ON public.transfer_requests;
CREATE TRIGGER trg_transfer_requests_updated_at
  BEFORE UPDATE ON public.transfer_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.transfer_requests_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  req_doc public.doctors%ROWTYPE;
  prev_doc_uid uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' THEN
      RAISE EXCEPTION 'New transfer requests must start with status pending';
    END IF;
    IF NEW.summary_text IS NOT NULL THEN
      RAISE EXCEPTION 'Summary cannot be preset when creating a transfer request';
    END IF;
    IF auth.uid() IS NOT NULL THEN
      NEW.requesting_user_id := auth.uid();
    END IF;
    IF NOT public.is_verified_doctor(NEW.requesting_user_id) THEN
      RAISE EXCEPTION 'Only verified doctors can create a transfer request';
    END IF;

    SELECT * INTO req_doc
    FROM public.doctors
    WHERE user_id = NEW.requesting_user_id
      AND status = 'verified'
    LIMIT 1;

    IF FOUND THEN
      NEW.requesting_doctor_id := req_doc.id;
      NEW.to_hospital_id := COALESCE(NEW.to_hospital_id, req_doc.hospital_id);
    END IF;

    IF NEW.from_doctor_id IS NOT NULL THEN
      SELECT d.user_id INTO prev_doc_uid
      FROM public.doctors d
      WHERE d.id = NEW.from_doctor_id;
      NEW.from_doctor_user_id := prev_doc_uid;
    END IF;

    NEW.expires_at := COALESCE(NEW.expires_at, now() + interval '7 days');
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.patient_id IS DISTINCT FROM OLD.patient_id
       OR NEW.requesting_doctor_id IS DISTINCT FROM OLD.requesting_doctor_id
       OR NEW.requesting_user_id IS DISTINCT FROM OLD.requesting_user_id THEN
      RAISE EXCEPTION 'Transfer patient and requesting doctor cannot be changed';
    END IF;

    -- System / cron / read-expiry transition to expired when past expires_at
    IF NEW.status = 'expired' AND OLD.status = 'pending' AND OLD.expires_at <= now() THEN
      RETURN NEW;
    END IF;

    -- Block approving any request whose 7-day window has expired
    IF OLD.status = 'pending' AND OLD.expires_at <= now() AND NEW.status = 'approved' THEN
      RAISE EXCEPTION 'This transfer request has expired after 7 days and cannot be approved';
    END IF;

    -- Previous doctor adding optional Transfer Summary
    IF current_setting('unicase.transfer_rpc', true) <> '1'
       AND auth.uid() IS NOT NULL
       AND auth.uid() = OLD.from_doctor_user_id
       AND NOT public.can_approve_patient_consent(OLD.patient_id) THEN
      IF NEW.status IS DISTINCT FROM OLD.status
         OR NEW.approved_grant_id IS DISTINCT FROM OLD.approved_grant_id
         OR NEW.approved_by IS DISTINCT FROM OLD.approved_by THEN
        RAISE EXCEPTION 'Only the patient or authorized delegate can approve or deny a transfer';
      END IF;
      IF OLD.status <> 'pending' OR OLD.expires_at <= now() THEN
        RAISE EXCEPTION 'Transfer summary can only be added while the request is pending and active';
      END IF;
      NEW.summary_added_by := auth.uid();
      NEW.summary_added_at := now();
      RETURN NEW;
    END IF;

    -- Patient / guardian / emergency helper approval or denial
    IF current_setting('unicase.transfer_rpc', true) <> '1'
       AND auth.uid() IS NOT NULL
       AND NOT public.can_approve_patient_consent(OLD.patient_id) THEN
      RAISE EXCEPTION 'Only the patient, approved guardian, or active Emergency Helper can respond to this transfer';
    END IF;

    IF NEW.status IN ('approved', 'denied') AND NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.responded_at := COALESCE(NEW.responded_at, now());
      NEW.approved_by := COALESCE(NEW.approved_by, auth.uid());
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transfer_requests_enforce ON public.transfer_requests;
CREATE TRIGGER trg_transfer_requests_enforce
  BEFORE INSERT OR UPDATE ON public.transfer_requests
  FOR EACH ROW EXECUTE FUNCTION public.transfer_requests_enforce_rules();

-- Also enforce 7-day expiry blocking on regular access_requests updates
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

ALTER TABLE public.transfer_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY transfer_requests_select_parties
  ON public.transfer_requests FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.is_emergency_helper_of(patient_id)
    OR (
      public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND (
        requesting_user_id = auth.uid()
        OR from_doctor_user_id = auth.uid()
      )
    )
  );

CREATE POLICY transfer_requests_insert_doctor
  ON public.transfer_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    requesting_user_id = auth.uid()
    AND status = 'pending'
    AND summary_text IS NULL
    AND public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
  );

CREATE POLICY transfer_requests_update_authorized
  ON public.transfer_requests FOR UPDATE
  TO authenticated
  USING (
    public.can_approve_patient_consent(patient_id)
    OR (
      from_doctor_user_id = auth.uid()
      AND public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
    )
  )
  WITH CHECK (
    public.can_approve_patient_consent(patient_id)
    OR (
      from_doctor_user_id = auth.uid()
      AND public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
    )
  );

-- ============================================================================
-- 3. Notifications Table + RLS + Immutability
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  patient_id uuid REFERENCES public.patients(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  link text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id
  ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_patient_id
  ON public.notifications(patient_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, read_at)
  WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at
  ON public.notifications(created_at DESC);

DROP TRIGGER IF EXISTS trg_notifications_updated_at ON public.notifications;
CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.notifications_only_mark_read()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (
    NEW.user_id IS DISTINCT FROM OLD.user_id
    OR NEW.type IS DISTINCT FROM OLD.type
    OR NEW.title IS DISTINCT FROM OLD.title
    OR NEW.body IS DISTINCT FROM OLD.body
    OR NEW.link IS DISTINCT FROM OLD.link
  ) THEN
    RAISE EXCEPTION 'Notifications cannot be altered except marking as read';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_only_mark_read ON public.notifications;
CREATE TRIGGER trg_notifications_only_mark_read
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.notifications_only_mark_read();

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY notifications_select_own
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY notifications_update_own
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================================
-- 4. Automatic Notification Triggers (Server-Side)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.notify_patient_approvers(
  target_patient_id uuid,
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
  recipient_uid uuid;
BEGIN
  FOR recipient_uid IN
    SELECT DISTINCT uid FROM (
      SELECT p.owner_user_id AS uid
      FROM public.patients p
      WHERE p.id = target_patient_id AND p.is_active = true
      UNION
      SELECT gl.guardian_user_id AS uid
      FROM public.guardian_links gl
      WHERE gl.patient_id = target_patient_id
        AND gl.status = 'approved'
        AND gl.can_approve_access = true
      UNION
      SELECT eh.helper_user_id AS uid
      FROM public.emergency_helpers eh
      WHERE eh.patient_id = target_patient_id
        AND eh.is_enabled = true
    ) recipients
    WHERE uid IS NOT NULL
  LOOP
    INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
    VALUES (recipient_uid, target_patient_id, notif_type, notif_title, notif_body, notif_link, notif_meta);
  END LOOP;
END;
$$;

-- Access requests -> notifications
CREATE OR REPLACE FUNCTION public.trg_notify_access_requests()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  hosp_label text;
  actor_label text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    actor_label := COALESCE(NULLIF(trim(NEW.requester_name), ''), CASE WHEN NEW.requester_role = 'nurse' THEN 'Clinic Nurse' ELSE 'Doctor' END);
    hosp_label := COALESCE(NULLIF(trim(NEW.hospital_name), ''), 'Clinic');

    PERFORM public.notify_patient_approvers(
      NEW.patient_id,
      'access_request',
      actor_label || ' wants to see your records',
      actor_label || ' from ' || hosp_label || ' asked for permission to view your records.',
      '/app/notifications',
      jsonb_build_object(
        'access_request_id', NEW.id,
        'requester_name', actor_label,
        'hospital_name', hosp_label,
        'requester_role', NEW.requester_role
      )
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved', 'denied') THEN
    INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
    VALUES (
      NEW.requester_user_id,
      NEW.patient_id,
      CASE WHEN NEW.status = 'approved' THEN 'access_approved' ELSE 'access_denied' END,
      CASE WHEN NEW.status = 'approved' THEN 'Patient allowed sharing' ELSE 'Sharing request declined' END,
      CASE
        WHEN NEW.status = 'approved' THEN 'A patient approved your permission request. You can open their shared chart now.'
        ELSE 'The patient declined your permission request.'
      END,
      CASE WHEN NEW.status = 'approved' THEN '/doctor/patient/' || NEW.patient_id::text ELSE '/doctor' END,
      jsonb_build_object('access_request_id', NEW.id, 'status', NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_access_requests_notify ON public.access_requests;
CREATE TRIGGER trg_access_requests_notify
  AFTER INSERT OR UPDATE ON public.access_requests
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_access_requests();

-- Transfer requests -> notifications (including previous doctor & patient/helpers)
CREATE OR REPLACE FUNCTION public.trg_notify_transfer_requests()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  req_doc_name text;
  to_hosp_name text;
  from_hosp_name text;
  card_code text;
  owner_uid uuid;
  helper_name_val text;
BEGIN
  SELECT d.display_name INTO req_doc_name FROM public.doctors d WHERE d.id = NEW.requesting_doctor_id;
  SELECT h.name INTO to_hosp_name FROM public.hospitals h WHERE h.id = NEW.to_hospital_id;
  SELECT h.name INTO from_hosp_name FROM public.hospitals h WHERE h.id = NEW.from_hospital_id;
  SELECT p.universal_id, p.owner_user_id INTO card_code, owner_uid FROM public.patients p WHERE p.id = NEW.patient_id;

  req_doc_name := COALESCE(req_doc_name, 'Receiving Doctor');
  to_hosp_name := COALESCE(to_hosp_name, 'Receiving Hospital');
  from_hosp_name := COALESCE(from_hosp_name, 'Previous Hospital');

  IF TG_OP = 'INSERT' THEN
    -- 1. Notify previous doctor (if real user account) to optionally write a Transfer Summary
    IF NEW.from_doctor_user_id IS NOT NULL AND NEW.from_doctor_user_id <> NEW.requesting_user_id THEN
      INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
      VALUES (
        NEW.from_doctor_user_id,
        NEW.patient_id,
        'transfer_summary_requested',
        'Hospital transfer summary requested',
        req_doc_name || ' (' || to_hosp_name || ') requested records transfer for Health Card ' || COALESCE(card_code, '') || '. You may add an optional Transfer Summary.',
        '/doctor/transfers',
        jsonb_build_object(
          'transfer_request_id', NEW.id,
          'to_hospital_name', to_hosp_name,
          'requesting_doctor_name', req_doc_name
        )
      );
    END IF;

    -- 2. Notify patient, approved guardians & active emergency helper
    PERFORM public.notify_patient_approvers(
      NEW.patient_id,
      'transfer_request',
      req_doc_name || ' wants your records from ' || from_hosp_name,
      req_doc_name || ' at ' || to_hosp_name || ' asked to transfer your records from ' || from_hosp_name || '. Nothing is shared unless you tap "Yes, allow".',
      '/app/notifications',
      jsonb_build_object(
        'transfer_request_id', NEW.id,
        'requesting_doctor_name', req_doc_name,
        'to_hospital_name', to_hosp_name,
        'from_hospital_name', from_hosp_name
      )
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Previous doctor added optional Transfer Summary
    IF NEW.summary_text IS NOT NULL AND OLD.summary_text IS NULL THEN
      PERFORM public.notify_patient_approvers(
        NEW.patient_id,
        'transfer_summary_added',
        'Transfer summary ready for your review',
        'Your previous doctor at ' || from_hosp_name || ' prepared an optional Transfer Summary for ' || req_doc_name || '. It stays locked until you tap "Yes, allow".',
        '/app/notifications',
        jsonb_build_object('transfer_request_id', NEW.id)
      );

      INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
      VALUES (
        NEW.requesting_user_id,
        NEW.patient_id,
        'transfer_summary_added',
        'Previous doctor added a Transfer Summary',
        'The previous doctor added an optional summary. It will unlock automatically once the patient approves your transfer request.',
        '/doctor/transfers',
        jsonb_build_object('transfer_request_id', NEW.id)
      );
    END IF;

    -- Patient or delegate approved / denied transfer
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('approved', 'denied') THEN
      INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
      VALUES (
        NEW.requesting_user_id,
        NEW.patient_id,
        CASE WHEN NEW.status = 'approved' THEN 'transfer_approved' ELSE 'transfer_denied' END,
        CASE WHEN NEW.status = 'approved' THEN 'Hospital transfer approved' ELSE 'Hospital transfer declined' END,
        CASE
          WHEN NEW.status = 'approved' THEN 'The patient approved your transfer request. Shared records and any transfer summary are now open.'
          ELSE 'The patient declined the transfer request. No records were shared.'
        END,
        CASE WHEN NEW.status = 'approved' THEN '/doctor/patient/' || NEW.patient_id::text ELSE '/doctor/transfers' END,
        jsonb_build_object('transfer_request_id', NEW.id, 'status', NEW.status)
      );

      -- If an Emergency Helper approved on the patient's behalf, notify the patient clearly!
      IF NEW.status = 'approved' AND NEW.approved_via_emergency_helper = true AND owner_uid IS NOT NULL THEN
        SELECT p.full_name INTO helper_name_val FROM public.profiles p WHERE p.id = NEW.approved_by;
        INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
        VALUES (
          owner_uid,
          NEW.patient_id,
          'emergency_helper_approved',
          'Your Emergency Helper approved a transfer request',
          COALESCE(NULLIF(trim(helper_name_val), ''), 'Your Emergency Helper') || ' allowed ' || req_doc_name || ' (' || to_hosp_name || ') to view your records on your behalf. You can stop sharing anytime.',
          '/app/audit',
          jsonb_build_object(
            'transfer_request_id', NEW.id,
            'helper_name', COALESCE(helper_name_val, 'Emergency Helper'),
            'doctor_name', req_doc_name,
            'hospital_name', to_hosp_name
          )
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transfer_requests_notify ON public.transfer_requests;
CREATE TRIGGER trg_transfer_requests_notify
  AFTER INSERT OR UPDATE ON public.transfer_requests
  FOR EACH ROW EXECUTE FUNCTION public.trg_notify_transfer_requests();

-- ============================================================================
-- 5. Read-Time Expiry & Scheduled Cleanup (pg_cron if available)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.expire_stale_requests()
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  expired_access int := 0;
  expired_transfers int := 0;
BEGIN
  UPDATE public.access_requests
  SET status = 'expired'
  WHERE status = 'pending'
    AND expires_at <= now();
  GET DIAGNOSTICS expired_access = ROW_COUNT;

  UPDATE public.transfer_requests
  SET status = 'expired'
  WHERE status = 'pending'
    AND expires_at <= now();
  GET DIAGNOSTICS expired_transfers = ROW_COUNT;

  RETURN expired_access + expired_transfers;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_requests() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expire_stale_requests() TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND to_regprocedure('cron.schedule(text,text,text)') IS NOT NULL THEN
    PERFORM cron.schedule(
      'unicase-expire-stale-requests',
      '0 * * * *',
      'SELECT public.expire_stale_requests();'
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END$$;

-- ============================================================================
-- 6. Server RPCs for Transfers, Summary Protection & Delegate Approvals
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_transfer_request(
  target_patient_id uuid,
  target_from_hospital_id uuid,
  target_from_doctor_id uuid,
  transfer_reason text
)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  req_doc public.doctors%ROWTYPE;
  prev_doc_uid uuid;
  clean_reason text;
  new_id uuid;
  from_hosp_name text;
  to_hosp_name text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification is required';
  END IF;
  IF NOT public.is_verified_doctor(auth.uid()) THEN
    RAISE EXCEPTION 'Only verified doctors can request a hospital transfer';
  END IF;

  clean_reason := trim(COALESCE(transfer_reason, ''));
  IF char_length(clean_reason) < 2 THEN
    RAISE EXCEPTION 'Please enter a short reason for the transfer';
  END IF;

  SELECT * INTO req_doc
  FROM public.doctors
  WHERE user_id = auth.uid()
    AND status = 'verified'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Doctor profile not found';
  END IF;

  IF target_from_doctor_id IS NOT NULL THEN
    SELECT d.user_id INTO prev_doc_uid
    FROM public.doctors d
    WHERE d.id = target_from_doctor_id;
  END IF;

  INSERT INTO public.transfer_requests (
    patient_id,
    requesting_doctor_id,
    requesting_user_id,
    to_hospital_id,
    from_hospital_id,
    from_doctor_id,
    from_doctor_user_id,
    reason,
    status,
    expires_at
  )
  VALUES (
    target_patient_id,
    req_doc.id,
    auth.uid(),
    req_doc.hospital_id,
    target_from_hospital_id,
    target_from_doctor_id,
    prev_doc_uid,
    clean_reason,
    'pending',
    now() + interval '7 days'
  )
  RETURNING id INTO new_id;

  SELECT h.name INTO from_hosp_name FROM public.hospitals h WHERE h.id = target_from_hospital_id;
  SELECT h.name INTO to_hosp_name FROM public.hospitals h WHERE h.id = req_doc.hospital_id;

  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    auth.uid(),
    target_patient_id,
    'transfer_requested',
    jsonb_build_object(
      'transfer_request_id', new_id,
      'actor_name', req_doc.display_name,
      'hospital_name', to_hosp_name,
      'from_hospital_name', from_hosp_name
    )
  );

  RETURN new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_transfer_request(uuid, uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_transfer_request(uuid, uuid, uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.add_transfer_summary(
  target_transfer_id uuid,
  summary text
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  tr public.transfer_requests%ROWTYPE;
  clean_summary text;
  doc_name text;
  hosp_name text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_aal2() OR NOT public.is_verified_doctor(auth.uid()) THEN
    RAISE EXCEPTION 'Verified doctor authentication with 2-step verification required';
  END IF;

  PERFORM public.expire_stale_requests();

  SELECT * INTO tr FROM public.transfer_requests WHERE id = target_transfer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transfer request not found';
  END IF;

  IF tr.from_doctor_user_id <> auth.uid() THEN
    RAISE EXCEPTION 'Only the previous doctor can write a Transfer Summary for this request';
  END IF;

  IF tr.status <> 'pending' OR tr.expires_at <= now() THEN
    RAISE EXCEPTION 'Transfer summary can only be added while the request is pending';
  END IF;

  clean_summary := trim(COALESCE(summary, ''));
  IF char_length(clean_summary) < 2 THEN
    RAISE EXCEPTION 'Please enter summary notes before saving';
  END IF;

  PERFORM set_config('unicase.transfer_rpc', '1', true);
  UPDATE public.transfer_requests
  SET summary_text = clean_summary,
      summary_added_by = auth.uid(),
      summary_added_at = now()
  WHERE id = target_transfer_id;
  PERFORM set_config('unicase.transfer_rpc', '0', true);

  SELECT d.display_name, h.name INTO doc_name, hosp_name
  FROM public.doctors d
  LEFT JOIN public.hospitals h ON h.id = d.hospital_id
  WHERE d.user_id = auth.uid();

  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    auth.uid(),
    tr.patient_id,
    'transfer_summary_added',
    jsonb_build_object(
      'transfer_request_id', tr.id,
      'actor_name', COALESCE(doc_name, 'Previous Doctor'),
      'hospital_name', hosp_name
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.add_transfer_summary(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_transfer_summary(uuid, text) TO authenticated;

-- Patient / guardian / Emergency Helper response to a transfer request
CREATE OR REPLACE FUNCTION public.respond_to_transfer_request(
  target_transfer_id uuid,
  decision text,
  grant_scope jsonb DEFAULT '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb,
  grant_duration_days int DEFAULT 7
)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  tr public.transfer_requests%ROWTYPE;
  req_doc public.doctors%ROWTYPE;
  to_hosp_name text;
  from_hosp_name text;
  via_helper boolean;
  actor_name_val text;
  grant_expiry timestamptz;
  created_grant_id uuid;
  audit_action_name text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF decision NOT IN ('approved', 'denied') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  PERFORM public.expire_stale_requests();

  SELECT * INTO tr FROM public.transfer_requests WHERE id = target_transfer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transfer request not found';
  END IF;

  IF NOT public.can_approve_patient_consent(tr.patient_id) THEN
    RAISE EXCEPTION 'You are not authorized to respond to this transfer request';
  END IF;

  IF tr.status = 'expired' OR tr.expires_at <= now() THEN
    UPDATE public.transfer_requests SET status = 'expired' WHERE id = tr.id AND status = 'pending';
    RAISE EXCEPTION 'This transfer request expired after 7 days and can no longer be approved';
  END IF;

  IF tr.status <> 'pending' THEN
    RAISE EXCEPTION 'This transfer request has already been answered';
  END IF;

  via_helper := (
    NOT public.is_patient_owner(tr.patient_id)
    AND NOT public.is_guardian_approver(tr.patient_id)
    AND public.is_emergency_helper_of(tr.patient_id)
  );

  SELECT p.full_name INTO actor_name_val FROM public.profiles p WHERE p.id = auth.uid();
  SELECT * INTO req_doc FROM public.doctors d WHERE d.id = tr.requesting_doctor_id;
  SELECT h.name INTO to_hosp_name FROM public.hospitals h WHERE h.id = tr.to_hospital_id;
  SELECT h.name INTO from_hosp_name FROM public.hospitals h WHERE h.id = tr.from_hospital_id;

  IF decision = 'denied' THEN
    PERFORM set_config('unicase.transfer_rpc', '1', true);
    UPDATE public.transfer_requests
    SET status = 'denied',
        responded_at = now(),
        approved_by = auth.uid(),
        approved_via_emergency_helper = via_helper
    WHERE id = tr.id;
    PERFORM set_config('unicase.transfer_rpc', '0', true);

    audit_action_name := CASE WHEN via_helper THEN 'emergency_helper_denied_transfer' ELSE 'transfer_request_denied' END;
    INSERT INTO public.audit_logs (user_id, patient_id, action, details)
    VALUES (
      auth.uid(),
      tr.patient_id,
      audit_action_name,
      jsonb_build_object(
        'transfer_request_id', tr.id,
        'actor_name', COALESCE(NULLIF(trim(actor_name_val), ''), 'Patient'),
        'doctor_name', req_doc.display_name,
        'hospital_name', to_hosp_name,
        'approved_via_emergency_helper', via_helper
      )
    );
    RETURN NULL;
  END IF;

  IF grant_duration_days IS NULL OR grant_duration_days <= 0 THEN
    grant_expiry := NULL;
  ELSE
    grant_expiry := now() + make_interval(days => grant_duration_days);
  END IF;

  INSERT INTO public.access_grants (
    patient_id,
    grantee_user_id,
    grantee_role,
    hospital_id,
    grantee_name,
    hospital_name,
    scope,
    expires_at,
    status,
    granted_by,
    granted_via_emergency_helper
  )
  VALUES (
    tr.patient_id,
    tr.requesting_user_id,
    'doctor',
    tr.to_hospital_id,
    req_doc.display_name,
    to_hosp_name,
    COALESCE(grant_scope, '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb),
    grant_expiry,
    'active',
    auth.uid(),
    via_helper
  )
  RETURNING id INTO created_grant_id;

  PERFORM set_config('unicase.transfer_rpc', '1', true);
  UPDATE public.transfer_requests
  SET status = 'approved',
      responded_at = now(),
      approved_by = auth.uid(),
      approved_grant_id = created_grant_id,
      approved_via_emergency_helper = via_helper
  WHERE id = tr.id;
  PERFORM set_config('unicase.transfer_rpc', '0', true);

  audit_action_name := CASE WHEN via_helper THEN 'emergency_helper_approved_transfer' ELSE 'transfer_request_approved' END;
  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    auth.uid(),
    tr.patient_id,
    audit_action_name,
    jsonb_build_object(
      'transfer_request_id', tr.id,
      'grant_id', created_grant_id,
      'actor_name', COALESCE(NULLIF(trim(actor_name_val), ''), 'Patient'),
      'doctor_name', req_doc.display_name,
      'hospital_name', to_hosp_name,
      'from_hospital_name', from_hosp_name,
      'duration_days', grant_duration_days,
      'expires_at', grant_expiry,
      'approved_via_emergency_helper', via_helper
    )
  );

  RETURN created_grant_id;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_transfer_request(uuid, text, jsonb, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_transfer_request(uuid, text, jsonb, int) TO authenticated;

-- Patient / guardian / Emergency Helper response to regular access_requests
CREATE OR REPLACE FUNCTION public.respond_to_access_request(
  target_request_id uuid,
  decision text,
  grant_scope jsonb DEFAULT '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb,
  grant_duration_days int DEFAULT 7
)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  ar public.access_requests%ROWTYPE;
  via_helper boolean;
  actor_name_val text;
  owner_uid uuid;
  grant_expiry timestamptz;
  final_scope jsonb;
  created_grant_id uuid;
  audit_action_name text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF decision NOT IN ('approved', 'denied') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  PERFORM public.expire_stale_requests();

  SELECT * INTO ar FROM public.access_requests WHERE id = target_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sharing request not found';
  END IF;

  IF NOT public.can_approve_patient_consent(ar.patient_id) THEN
    RAISE EXCEPTION 'You are not authorized to respond to this sharing request';
  END IF;

  IF ar.status = 'expired' OR ar.expires_at <= now() THEN
    UPDATE public.access_requests SET status = 'expired' WHERE id = ar.id AND status = 'pending';
    RAISE EXCEPTION 'This request expired after 7 days and can no longer be approved';
  END IF;

  IF ar.status <> 'pending' THEN
    RAISE EXCEPTION 'This request has already been answered';
  END IF;

  via_helper := (
    NOT public.is_patient_owner(ar.patient_id)
    AND NOT public.is_guardian_approver(ar.patient_id)
    AND public.is_emergency_helper_of(ar.patient_id)
  );

  SELECT p.full_name INTO actor_name_val FROM public.profiles p WHERE p.id = auth.uid();
  SELECT pt.owner_user_id INTO owner_uid FROM public.patients pt WHERE pt.id = ar.patient_id;

  IF decision = 'denied' THEN
    UPDATE public.access_requests SET status = 'denied', responded_at = now() WHERE id = ar.id;
    audit_action_name := CASE WHEN via_helper THEN 'emergency_helper_denied_access' ELSE 'access_request_denied' END;
    INSERT INTO public.audit_logs (user_id, patient_id, action, details)
    VALUES (
      auth.uid(),
      ar.patient_id,
      audit_action_name,
      jsonb_build_object(
        'request_id', ar.id,
        'actor_name', COALESCE(NULLIF(trim(actor_name_val), ''), 'Patient'),
        'requester_name', ar.requester_name,
        'hospital_name', ar.hospital_name,
        'approved_via_emergency_helper', via_helper
      )
    );
    RETURN NULL;
  END IF;

  IF ar.requester_role = 'nurse' THEN
    final_scope := '{"mode":"categories","categories":["patient_card","vitals","allergy_record"],"nurse_limited":true}'::jsonb;
  ELSE
    final_scope := COALESCE(grant_scope, '{"mode":"all","categories":[],"nurse_limited":false}'::jsonb);
  END IF;

  IF grant_duration_days IS NULL OR grant_duration_days <= 0 THEN
    grant_expiry := NULL;
  ELSE
    grant_expiry := now() + make_interval(days => grant_duration_days);
  END IF;

  INSERT INTO public.access_grants (
    patient_id,
    grantee_user_id,
    grantee_role,
    hospital_id,
    grantee_name,
    hospital_name,
    scope,
    expires_at,
    status,
    granted_by,
    granted_via_emergency_helper
  )
  VALUES (
    ar.patient_id,
    ar.requester_user_id,
    ar.requester_role,
    ar.hospital_id,
    ar.requester_name,
    ar.hospital_name,
    final_scope,
    grant_expiry,
    'active',
    auth.uid(),
    via_helper
  )
  RETURNING id INTO created_grant_id;

  UPDATE public.access_requests SET status = 'approved', responded_at = now() WHERE id = ar.id;

  audit_action_name := CASE WHEN via_helper THEN 'emergency_helper_approved_access' ELSE 'access_grant_approved' END;
  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    auth.uid(),
    ar.patient_id,
    audit_action_name,
    jsonb_build_object(
      'request_id', ar.id,
      'grant_id', created_grant_id,
      'actor_name', COALESCE(NULLIF(trim(actor_name_val), ''), 'Patient'),
      'grantee_user_id', ar.requester_user_id,
      'grantee_name', ar.requester_name,
      'hospital_name', ar.hospital_name,
      'scope', final_scope,
      'expires_at', grant_expiry,
      'approved_via_emergency_helper', via_helper
    )
  );

  -- Notify patient afterwards when approved by their Emergency Helper
  IF via_helper AND owner_uid IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, patient_id, type, title, body, link, metadata)
    VALUES (
      owner_uid,
      ar.patient_id,
      'emergency_helper_approved',
      'Your Emergency Helper approved a sharing request',
      COALESCE(NULLIF(trim(actor_name_val), ''), 'Your Emergency Helper') || ' allowed ' || COALESCE(ar.requester_name, 'Doctor') || ' (' || COALESCE(ar.hospital_name, 'Clinic') || ') to view your records on your behalf. You can stop sharing anytime.',
      '/app/audit',
      jsonb_build_object(
        'request_id', ar.id,
        'helper_name', COALESCE(actor_name_val, 'Emergency Helper'),
        'grantee_name', ar.requester_name,
        'hospital_name', ar.hospital_name
      )
    );
  END IF;

  RETURN created_grant_id;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_to_access_request(uuid, text, jsonb, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_to_access_request(uuid, text, jsonb, int) TO authenticated;

-- Safe Doctor Transfer list RPC:
-- - Expires stale >7d requests on read
-- - NEVER exposes summary_text to the receiving doctor before status = 'approved'
-- - NEVER exposes patient name before status = 'approved'
CREATE OR REPLACE FUNCTION public.get_doctor_transfers()
RETURNS TABLE (
  id uuid,
  patient_id uuid,
  universal_id text,
  patient_name text,
  direction text,
  requesting_doctor_id uuid,
  requesting_doctor_name text,
  to_hospital_id uuid,
  to_hospital_name text,
  from_hospital_id uuid,
  from_hospital_name text,
  from_doctor_id uuid,
  from_doctor_name text,
  reason text,
  status public.access_request_status,
  has_summary boolean,
  summary_text text,
  summary_added_at timestamptz,
  approved_via_emergency_helper boolean,
  expires_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT public.is_aal2() OR NOT public.is_verified_doctor(auth.uid()) THEN
    RAISE EXCEPTION 'Verified doctor with 2-step verification required';
  END IF;

  PERFORM public.expire_stale_requests();

  RETURN QUERY
  SELECT
    tr.id,
    tr.patient_id,
    pt.universal_id,
    CASE
      WHEN tr.status = 'approved' AND public.has_active_grant(tr.patient_id, 'patient_card')
      THEN pt.full_name
      ELSE NULL
    END AS patient_name,
    CASE
      WHEN tr.requesting_user_id = auth.uid() THEN 'outgoing'::text
      ELSE 'incoming'::text
    END AS direction,
    tr.requesting_doctor_id,
    rd.display_name AS requesting_doctor_name,
    tr.to_hospital_id,
    th.name AS to_hospital_name,
    tr.from_hospital_id,
    fh.name AS from_hospital_name,
    tr.from_doctor_id,
    fd.display_name AS from_doctor_name,
    tr.reason,
    tr.status,
    (tr.summary_text IS NOT NULL) AS has_summary,
    -- CRITICAL: receiving doctor NEVER receives summary_text until approved!
    CASE
      WHEN tr.status = 'approved' OR tr.from_doctor_user_id = auth.uid()
      THEN tr.summary_text
      ELSE NULL
    END AS summary_text,
    tr.summary_added_at,
    tr.approved_via_emergency_helper,
    tr.expires_at,
    tr.responded_at,
    tr.created_at
  FROM public.transfer_requests tr
  JOIN public.patients pt ON pt.id = tr.patient_id
  LEFT JOIN public.doctors rd ON rd.id = tr.requesting_doctor_id
  LEFT JOIN public.hospitals th ON th.id = tr.to_hospital_id
  LEFT JOIN public.hospitals fh ON fh.id = tr.from_hospital_id
  LEFT JOIN public.doctors fd ON fd.id = tr.from_doctor_id
  WHERE tr.requesting_user_id = auth.uid()
     OR tr.from_doctor_user_id = auth.uid()
  ORDER BY tr.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_doctor_transfers() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_doctor_transfers() TO authenticated;

-- Patient / Delegate Transfer list RPC (also checks expiry on read)
CREATE OR REPLACE FUNCTION public.get_patient_transfer_requests(target_patient_id uuid)
RETURNS TABLE (
  id uuid,
  patient_id uuid,
  requesting_doctor_id uuid,
  requesting_doctor_name text,
  to_hospital_id uuid,
  to_hospital_name text,
  from_hospital_id uuid,
  from_hospital_name text,
  from_doctor_id uuid,
  from_doctor_name text,
  reason text,
  status public.access_request_status,
  has_summary boolean,
  summary_text text,
  summary_added_at timestamptz,
  approved_via_emergency_helper boolean,
  expires_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.can_access_patient_records(target_patient_id)
    OR public.can_approve_patient_consent(target_patient_id)
  ) THEN
    RAISE EXCEPTION 'Not authorized to view transfer requests for this patient';
  END IF;

  PERFORM public.expire_stale_requests();

  RETURN QUERY
  SELECT
    tr.id,
    tr.patient_id,
    tr.requesting_doctor_id,
    rd.display_name AS requesting_doctor_name,
    tr.to_hospital_id,
    th.name AS to_hospital_name,
    tr.from_hospital_id,
    fh.name AS from_hospital_name,
    tr.from_doctor_id,
    fd.display_name AS from_doctor_name,
    tr.reason,
    tr.status,
    (tr.summary_text IS NOT NULL) AS has_summary,
    tr.summary_text,
    tr.summary_added_at,
    tr.approved_via_emergency_helper,
    tr.expires_at,
    tr.responded_at,
    tr.created_at
  FROM public.transfer_requests tr
  LEFT JOIN public.doctors rd ON rd.id = tr.requesting_doctor_id
  LEFT JOIN public.hospitals th ON th.id = tr.to_hospital_id
  LEFT JOIN public.hospitals fh ON fh.id = tr.from_hospital_id
  LEFT JOIN public.doctors fd ON fd.id = tr.from_doctor_id
  WHERE tr.patient_id = target_patient_id
  ORDER BY tr.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_patient_transfer_requests(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_patient_transfer_requests(uuid) TO authenticated;
