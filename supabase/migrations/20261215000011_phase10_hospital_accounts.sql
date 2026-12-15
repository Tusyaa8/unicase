-- ============================================================================
-- UniCase Phase 10 Migration: Hospital Accounts & Applications
-- Do NOT execute automatically; run manually via Supabase CLI / SQL editor.
-- ============================================================================

-- 1. Status enum for hospital applications
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'hospital_application_status'
  ) THEN
    CREATE TYPE public.hospital_application_status AS ENUM (
      'pending',
      'approved',
      'rejected'
    );
  END IF;
END$$;

-- 2. Hospital Admins join table (one hospital per admin user in this version)
CREATE TABLE IF NOT EXISTS public.hospital_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hospital_admins_hospital_id
  ON public.hospital_admins(hospital_id);
CREATE INDEX IF NOT EXISTS idx_hospital_admins_created_by
  ON public.hospital_admins(created_by);

DROP TRIGGER IF EXISTS trg_hospital_admins_updated_at ON public.hospital_admins;
CREATE TRIGGER trg_hospital_admins_updated_at
  BEFORE UPDATE ON public.hospital_admins
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.hospital_admins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS hospital_admins_select_own_or_super_admin ON public.hospital_admins;
CREATE POLICY hospital_admins_select_own_or_super_admin
  ON public.hospital_admins FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS hospital_admins_insert_super_admin ON public.hospital_admins;
CREATE POLICY hospital_admins_insert_super_admin
  ON public.hospital_admins FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS hospital_admins_delete_super_admin ON public.hospital_admins;
CREATE POLICY hospital_admins_delete_super_admin
  ON public.hospital_admins FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

-- Keep is_hospital_admin_of aligned with both profiles.hospital_id and hospital_admins
CREATE OR REPLACE FUNCTION public.is_hospital_admin_of(uid uuid, target_hospital_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = uid
      AND p.role = 'hospital_admin'
      AND (
        p.hospital_id = target_hospital_id
        OR EXISTS (
          SELECT 1
          FROM public.hospital_admins ha
          WHERE ha.user_id = uid
            AND ha.hospital_id = target_hospital_id
        )
      )
  );
$$;

-- 3. Hospital Applications table (document_path stored in private "credentials" bucket)
CREATE TABLE IF NOT EXISTS public.hospital_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  new_hospital_name text,
  city text NOT NULL CHECK (char_length(trim(city)) BETWEEN 2 AND 120),
  registration_no text NOT NULL CHECK (char_length(trim(registration_no)) BETWEEN 2 AND 120),
  contact_person text NOT NULL DEFAULT '' CHECK (char_length(trim(contact_person)) BETWEEN 2 AND 160),
  contact_phone text NOT NULL CHECK (char_length(trim(contact_phone)) BETWEEN 5 AND 40),
  contact_email text NOT NULL CHECK (char_length(trim(contact_email)) BETWEEN 5 AND 160),
  document_path text NOT NULL CHECK (char_length(trim(document_path)) >= 5),
  status public.hospital_application_status NOT NULL DEFAULT 'pending',
  rejection_reason text,
  decided_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT hospital_applications_target_required CHECK (
    hospital_id IS NOT NULL
    OR NULLIF(trim(COALESCE(new_hospital_name, '')), '') IS NOT NULL
  )
);

CREATE INDEX IF NOT EXISTS idx_hospital_applications_applicant_user_id
  ON public.hospital_applications(applicant_user_id);
CREATE INDEX IF NOT EXISTS idx_hospital_applications_hospital_id
  ON public.hospital_applications(hospital_id);
CREATE INDEX IF NOT EXISTS idx_hospital_applications_status
  ON public.hospital_applications(status);
CREATE INDEX IF NOT EXISTS idx_hospital_applications_decided_by
  ON public.hospital_applications(decided_by);

DROP TRIGGER IF EXISTS trg_hospital_applications_updated_at ON public.hospital_applications;
CREATE TRIGGER trg_hospital_applications_updated_at
  BEFORE UPDATE ON public.hospital_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Protect approval/rejection fields from non-super_admin or self-approval tampering
CREATE OR REPLACE FUNCTION public.hospital_applications_enforce_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL AND NEW.applicant_user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Applicant user must match authenticated user';
    END IF;
    NEW.status := 'pending';
    NEW.rejection_reason := NULL;
    NEW.decided_by := NULL;
    NEW.decided_at := NULL;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
      RAISE EXCEPTION 'Only a super_admin can decide hospital applications';
    END IF;
    IF auth.uid() IS NOT NULL
       AND NEW.status IN ('approved', 'rejected')
       AND OLD.applicant_user_id = auth.uid() THEN
      RAISE EXCEPTION 'An applicant cannot approve or reject their own hospital application';
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_hospital_applications_enforce ON public.hospital_applications;
CREATE TRIGGER trg_hospital_applications_enforce
  BEFORE INSERT OR UPDATE ON public.hospital_applications
  FOR EACH ROW EXECUTE FUNCTION public.hospital_applications_enforce_rules();

ALTER TABLE public.hospital_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS hospital_applications_select_own_or_super_admin ON public.hospital_applications;
CREATE POLICY hospital_applications_select_own_or_super_admin
  ON public.hospital_applications FOR SELECT
  TO authenticated
  USING (
    applicant_user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
  );

DROP POLICY IF EXISTS hospital_applications_insert_own ON public.hospital_applications;
CREATE POLICY hospital_applications_insert_own
  ON public.hospital_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    applicant_user_id = auth.uid()
    AND status = 'pending'
    AND decided_by IS NULL
    AND decided_at IS NULL
    AND rejection_reason IS NULL
  );

DROP POLICY IF EXISTS hospital_applications_update_super_admin ON public.hospital_applications;
CREATE POLICY hospital_applications_update_super_admin
  ON public.hospital_applications FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- 4. Server RPC: Submit Hospital Application (keeps caller's existing role until approved)
CREATE OR REPLACE FUNCTION public.submit_hospital_application(
  target_hospital_id uuid DEFAULT NULL,
  input_new_hospital_name text DEFAULT NULL,
  input_city text DEFAULT NULL,
  input_registration_no text DEFAULT NULL,
  input_contact_person text DEFAULT NULL,
  input_contact_phone text DEFAULT NULL,
  input_contact_email text DEFAULT NULL,
  input_document_path text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  caller_role public.user_role;
  hosp_rec public.hospitals%ROWTYPE;
  resolved_city text;
  clean_new_name text := NULLIF(trim(COALESCE(input_new_hospital_name, '')), '');
  clean_reg_no text := trim(COALESCE(input_registration_no, ''));
  clean_person text := trim(COALESCE(input_contact_person, ''));
  clean_phone text := trim(COALESCE(input_contact_phone, ''));
  clean_email text := trim(COALESCE(input_contact_email, ''));
  clean_doc_path text := trim(COALESCE(input_document_path, ''));
  created_app_id uuid;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT role INTO caller_role FROM public.profiles WHERE id = caller_uid;
  IF caller_role = 'hospital_admin'
     OR EXISTS (SELECT 1 FROM public.hospital_admins ha WHERE ha.user_id = caller_uid) THEN
    RAISE EXCEPTION 'Your account already administers a hospital';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.hospital_applications ha
    WHERE ha.applicant_user_id = caller_uid
      AND ha.status = 'pending'
  ) THEN
    RAISE EXCEPTION 'You already have a hospital application under review';
  END IF;

  IF target_hospital_id IS NOT NULL THEN
    SELECT * INTO hosp_rec
    FROM public.hospitals h
    WHERE h.id = target_hospital_id
      AND h.is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected hospital was not found';
    END IF;
    resolved_city := COALESCE(NULLIF(trim(COALESCE(input_city, '')), ''), hosp_rec.city);
    clean_new_name := NULL;
  ELSE
    IF clean_new_name IS NULL OR char_length(clean_new_name) < 2 THEN
      RAISE EXCEPTION 'Please enter your hospital name';
    END IF;
    resolved_city := trim(COALESCE(input_city, ''));
    IF char_length(resolved_city) < 2 THEN
      RAISE EXCEPTION 'Please enter the hospital city or town';
    END IF;
  END IF;

  IF char_length(clean_reg_no) < 2 THEN
    RAISE EXCEPTION 'Please enter the hospital registration number';
  END IF;
  IF char_length(clean_person) < 2 THEN
    RAISE EXCEPTION 'Please enter the contact person name';
  END IF;
  IF char_length(clean_phone) < 5 THEN
    RAISE EXCEPTION 'Please enter a valid contact phone number';
  END IF;
  IF char_length(clean_email) < 5 OR position('@' IN clean_email) = 0 THEN
    RAISE EXCEPTION 'Please enter a valid official email address';
  END IF;
  IF clean_doc_path = ''
     OR position('..' IN clean_doc_path) > 0
     OR split_part(clean_doc_path, '/', 1) <> caller_uid::text THEN
    RAISE EXCEPTION 'Valid hospital registration document upload is required';
  END IF;

  INSERT INTO public.hospital_applications (
    applicant_user_id,
    hospital_id,
    new_hospital_name,
    city,
    registration_no,
    contact_person,
    contact_phone,
    contact_email,
    document_path,
    status
  )
  VALUES (
    caller_uid,
    target_hospital_id,
    clean_new_name,
    resolved_city,
    clean_reg_no,
    clean_person,
    clean_phone,
    clean_email,
    clean_doc_path,
    'pending'
  )
  RETURNING id INTO created_app_id;

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_application_submitted',
    jsonb_build_object(
      'application_id', created_app_id,
      'hospital_id', target_hospital_id,
      'new_hospital_name', clean_new_name,
      'city', resolved_city,
      'registration_no', clean_reg_no
    )
  );

  RETURN created_app_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_hospital_application(uuid, text, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_hospital_application(uuid, text, text, text, text, text, text, text) TO authenticated;

-- 5. Server RPC: Approve Hospital Application (super_admin ONLY, non-self, promotes applicant -> hospital_admin)
CREATE OR REPLACE FUNCTION public.approve_hospital_application(target_app_id uuid)
RETURNS uuid
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  app_rec public.hospital_applications%ROWTYPE;
  resolved_hospital_id uuid;
  resolved_hospital_name text;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'super_admin') THEN
    RAISE EXCEPTION 'Only a super_admin can approve hospital applications';
  END IF;

  SELECT * INTO app_rec
  FROM public.hospital_applications
  WHERE id = target_app_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hospital application not found';
  END IF;

  IF app_rec.applicant_user_id = caller_uid THEN
    RAISE EXCEPTION 'An applicant cannot approve their own hospital application';
  END IF;

  IF app_rec.status <> 'pending' THEN
    RAISE EXCEPTION 'This hospital application has already been decided';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.hospital_admins ha WHERE ha.user_id = app_rec.applicant_user_id
  ) THEN
    RAISE EXCEPTION 'This user already administers a hospital';
  END IF;

  IF app_rec.hospital_id IS NOT NULL THEN
    resolved_hospital_id := app_rec.hospital_id;
    UPDATE public.hospitals
    SET is_active = true
    WHERE id = resolved_hospital_id
    RETURNING name INTO resolved_hospital_name;
  ELSE
    INSERT INTO public.hospitals (
      name,
      city,
      state,
      registration_no,
      is_demo,
      is_active
    )
    VALUES (
      trim(app_rec.new_hospital_name),
      trim(app_rec.city),
      'Tamil Nadu',
      trim(app_rec.registration_no),
      false,
      true
    )
    RETURNING id, name INTO resolved_hospital_id, resolved_hospital_name;
  END IF;

  INSERT INTO public.hospital_admins (user_id, hospital_id, created_by)
  VALUES (app_rec.applicant_user_id, resolved_hospital_id, caller_uid);

  UPDATE public.profiles
  SET role = 'hospital_admin',
      hospital_id = resolved_hospital_id
  WHERE id = app_rec.applicant_user_id;

  UPDATE public.hospital_applications
  SET status = 'approved',
      hospital_id = resolved_hospital_id,
      rejection_reason = NULL,
      decided_by = caller_uid,
      decided_at = now()
  WHERE id = app_rec.id;

  INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
  VALUES (
    app_rec.applicant_user_id,
    'hospital_application_approved',
    'Hospital account approved',
    'Your application for ' || COALESCE(resolved_hospital_name, app_rec.new_hospital_name, 'your hospital') || ' is approved. Sign in and complete two-step verification to open your Hospital Admin workspace.',
    '/admin',
    jsonb_build_object(
      'application_id', app_rec.id,
      'hospital_id', resolved_hospital_id,
      'hospital_name', resolved_hospital_name
    )
  );

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_application_approved',
    jsonb_build_object(
      'application_id', app_rec.id,
      'applicant_user_id', app_rec.applicant_user_id,
      'hospital_id', resolved_hospital_id,
      'hospital_name', resolved_hospital_name,
      'registration_no', app_rec.registration_no
    )
  );

  RETURN resolved_hospital_id;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_hospital_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_hospital_application(uuid) TO authenticated;

-- 6. Server RPC: Reject Hospital Application (super_admin ONLY, reason required, role stays unchanged)
CREATE OR REPLACE FUNCTION public.reject_hospital_application(
  target_app_id uuid,
  reason text
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  app_rec public.hospital_applications%ROWTYPE;
  clean_reason text := trim(COALESCE(reason, ''));
  hosp_label text;
BEGIN
  IF caller_uid IS NULL OR NOT public.has_role(caller_uid, 'super_admin') THEN
    RAISE EXCEPTION 'Only a super_admin can reject hospital applications';
  END IF;

  IF char_length(clean_reason) < 3 THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  SELECT * INTO app_rec
  FROM public.hospital_applications
  WHERE id = target_app_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Hospital application not found';
  END IF;

  IF app_rec.applicant_user_id = caller_uid THEN
    RAISE EXCEPTION 'An applicant cannot decide their own hospital application';
  END IF;

  IF app_rec.status <> 'pending' THEN
    RAISE EXCEPTION 'This hospital application has already been decided';
  END IF;

  IF app_rec.hospital_id IS NOT NULL THEN
    SELECT name INTO hosp_label FROM public.hospitals WHERE id = app_rec.hospital_id;
  ELSE
    hosp_label := app_rec.new_hospital_name;
  END IF;

  UPDATE public.hospital_applications
  SET status = 'rejected',
      rejection_reason = clean_reason,
      decided_by = caller_uid,
      decided_at = now()
  WHERE id = app_rec.id;

  INSERT INTO public.notifications (user_id, type, title, body, link, metadata)
  VALUES (
    app_rec.applicant_user_id,
    'hospital_application_rejected',
    'Hospital application needs attention',
    'Your application for ' || COALESCE(hosp_label, 'your hospital') || ' was not approved. Reason: ' || clean_reason,
    '/hospital/register',
    jsonb_build_object(
      'application_id', app_rec.id,
      'reason', clean_reason
    )
  );

  INSERT INTO public.audit_logs (user_id, action, details)
  VALUES (
    caller_uid,
    'hospital_application_rejected',
    jsonb_build_object(
      'application_id', app_rec.id,
      'applicant_user_id', app_rec.applicant_user_id,
      'reason', clean_reason
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_hospital_application(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_hospital_application(uuid, text) TO authenticated;
