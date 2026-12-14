-- ============================================================================
-- UniCase Phase 8 Migration:
--   - Structured Prescriptions & Prescription Items (RLS, server >=128-bit token)
--   - Lookup Log & IP Rate Limiting for Public /rx/:token
--   - SECURITY DEFINER Public Prescription RPC (ONLY first name, age, hospital,
--     doctor, date, diagnosis/notes, medicines — NO universal_id, address, phone)
--   - Disable / Expire Prescription RPC & Audit Logging
-- ============================================================================

-- 1. Prescription status enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'prescription_status') THEN
    CREATE TYPE public.prescription_status AS ENUM (
      'active',
      'disabled',
      'expired'
    );
  END IF;
END$$;

-- 2. Server-only >=128-bit CSPRNG token generator (160 bits of random hex)
CREATE OR REPLACE FUNCTION public.generate_prescription_token()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  candidate text;
  exists_already boolean;
BEGIN
  LOOP
    candidate := 'rx_' || encode(gen_random_bytes(20), 'hex');
    SELECT EXISTS (
      SELECT 1 FROM public.prescriptions WHERE token = candidate
    ) INTO exists_already;
    IF NOT exists_already THEN
      RETURN candidate;
    END IF;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.generate_prescription_token() FROM PUBLIC, anon, authenticated;

-- 3. Tables
CREATE TABLE IF NOT EXISTS public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  doctor_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  token text NOT NULL UNIQUE DEFAULT public.generate_prescription_token(),
  status public.prescription_status NOT NULL DEFAULT 'active',
  diagnosis text,
  notes text,
  doctor_name text NOT NULL,
  doctor_registration_no text NOT NULL,
  hospital_name text,
  hospital_city text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  expires_at date,
  disabled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  disabled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prescription_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  medicine text NOT NULL CHECK (char_length(trim(medicine)) BETWEEN 1 AND 200),
  strength text,
  dose text,
  frequency text,
  duration text,
  instructions text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prescription_lookup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid REFERENCES public.prescriptions(id) ON DELETE SET NULL,
  token_hash text NOT NULL,
  ip text NOT NULL,
  outcome text NOT NULL CHECK (outcome IN ('found', 'not_found', 'disabled', 'expired', 'rate_limited')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes on all FKs and lookup fields
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON public.prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON public.prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_user_id ON public.prescriptions(doctor_user_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_hospital_id ON public.prescriptions(hospital_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_disabled_by ON public.prescriptions(disabled_by);
CREATE UNIQUE INDEX IF NOT EXISTS idx_prescriptions_token ON public.prescriptions(token);

CREATE INDEX IF NOT EXISTS idx_prescription_items_prescription_id ON public.prescription_items(prescription_id);

CREATE INDEX IF NOT EXISTS idx_prescription_lookup_logs_prescription_id ON public.prescription_lookup_logs(prescription_id);
CREATE INDEX IF NOT EXISTS idx_prescription_lookup_logs_ip_created ON public.prescription_lookup_logs(ip, created_at DESC);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_prescriptions_updated_at ON public.prescriptions;
CREATE TRIGGER trg_prescriptions_updated_at
  BEFORE UPDATE ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_prescription_items_updated_at ON public.prescription_items;
CREATE TRIGGER trg_prescription_items_updated_at
  BEFORE UPDATE ON public.prescription_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_prescription_lookup_logs_updated_at ON public.prescription_lookup_logs;
CREATE TRIGGER trg_prescription_lookup_logs_updated_at
  BEFORE UPDATE ON public.prescription_lookup_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Server integrity triggers on prescriptions
CREATE OR REPLACE FUNCTION public.prescriptions_enforce_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  doc_id uuid;
  doc_name text;
  doc_reg text;
  hosp_id uuid;
  hosp_name text;
  hosp_city text;
BEGIN
  -- Always generate a fresh >=128-bit token server-side
  NEW.token := public.generate_prescription_token();
  NEW.status := 'active';
  NEW.disabled_by := NULL;
  NEW.disabled_at := NULL;

  IF auth.uid() IS NOT NULL THEN
    NEW.doctor_user_id := auth.uid();
  END IF;

  SELECT d.id, d.display_name, d.registration_no, d.hospital_id, h.name, h.city
  INTO doc_id, doc_name, doc_reg, hosp_id, hosp_name, hosp_city
  FROM public.doctors d
  LEFT JOIN public.hospitals h ON h.id = d.hospital_id
  WHERE d.user_id = NEW.doctor_user_id
    AND d.status = 'verified'
  LIMIT 1;

  IF doc_id IS NULL THEN
    RAISE EXCEPTION 'Only verified doctors can issue prescriptions';
  END IF;

  NEW.doctor_id := doc_id;
  NEW.doctor_name := doc_name;
  NEW.doctor_registration_no := doc_reg;
  NEW.hospital_id := COALESCE(NEW.hospital_id, hosp_id);
  NEW.hospital_name := COALESCE(NULLIF(trim(NEW.hospital_name), ''), hosp_name);
  NEW.hospital_city := COALESCE(NULLIF(trim(NEW.hospital_city), ''), hosp_city);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prescriptions_enforce_insert ON public.prescriptions;
CREATE TRIGGER trg_prescriptions_enforce_insert
  BEFORE INSERT ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.prescriptions_enforce_insert();

CREATE OR REPLACE FUNCTION public.prescriptions_protect_immutable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.token IS DISTINCT FROM OLD.token
     OR NEW.patient_id IS DISTINCT FROM OLD.patient_id
     OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id
     OR NEW.doctor_user_id IS DISTINCT FROM OLD.doctor_user_id
     OR NEW.doctor_name IS DISTINCT FROM OLD.doctor_name
     OR NEW.doctor_registration_no IS DISTINCT FROM OLD.doctor_registration_no
     OR NEW.issued_at IS DISTINCT FROM OLD.issued_at
     OR NEW.diagnosis IS DISTINCT FROM OLD.diagnosis
     OR NEW.notes IS DISTINCT FROM OLD.notes THEN
    RAISE EXCEPTION 'Issued prescription details and token cannot be altered; disable or expire it instead';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prescriptions_protect_immutable ON public.prescriptions;
CREATE TRIGGER trg_prescriptions_protect_immutable
  BEFORE UPDATE ON public.prescriptions
  FOR EACH ROW EXECUTE FUNCTION public.prescriptions_protect_immutable();

-- 5. Helper: safely extract caller IP from PostgREST request.headers
CREATE OR REPLACE FUNCTION public.extract_request_ip()
RETURNS text
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  headers_raw text;
  headers_json jsonb;
  resolved_ip text;
BEGIN
  headers_raw := current_setting('request.headers', true);
  IF headers_raw IS NULL OR headers_raw = '' THEN
    RETURN NULL;
  END IF;

  BEGIN
    headers_json := headers_raw::jsonb;
    resolved_ip := COALESCE(
      NULLIF(trim(headers_json->>'cf-connecting-ip'), ''),
      NULLIF(trim(split_part(COALESCE(headers_json->>'x-forwarded-for', ''), ',', 1)), ''),
      NULLIF(trim(headers_json->>'x-real-ip'), '')
    );
  EXCEPTION WHEN OTHERS THEN
    resolved_ip := NULL;
  END;

  RETURN resolved_ip;
END;
$$;

-- 6. Row Level Security (ZERO anon table access; public reads go ONLY via SECURITY DEFINER RPC)
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_lookup_logs ENABLE ROW LEVEL SECURITY;

REVOKE DELETE ON public.prescriptions FROM PUBLIC, anon, authenticated;
REVOKE UPDATE, DELETE ON public.prescription_items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.prescription_lookup_logs FROM PUBLIC, anon;

CREATE POLICY prescriptions_select_authorized
  ON public.prescriptions FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'medicines')
  );

CREATE POLICY prescriptions_insert_doctor
  ON public.prescriptions FOR INSERT
  TO authenticated
  WITH CHECK (
    doctor_user_id = auth.uid()
    AND public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
    AND public.has_active_grant(patient_id, 'medicines')
  );

CREATE POLICY prescriptions_update_disable
  ON public.prescriptions FOR UPDATE
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR (
      doctor_user_id = auth.uid()
      AND public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND public.has_active_grant(patient_id, 'medicines')
    )
  )
  WITH CHECK (
    status IN ('disabled', 'expired')
  );

CREATE POLICY prescription_items_select_authorized
  ON public.prescription_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.prescriptions pr
      WHERE pr.id = prescription_id
        AND (
          public.can_access_patient_records(pr.patient_id)
          OR public.has_active_grant(pr.patient_id, 'medicines')
        )
    )
  );

CREATE POLICY prescription_items_insert_doctor
  ON public.prescription_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.prescriptions pr
      WHERE pr.id = prescription_id
        AND pr.doctor_user_id = auth.uid()
        AND public.is_aal2()
        AND public.is_verified_doctor(auth.uid())
        AND public.has_active_grant(pr.patient_id, 'medicines')
    )
  );

CREATE POLICY prescription_lookup_logs_select_super_admin
  ON public.prescription_lookup_logs FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

-- 7. Doctor RPC: Create structured prescription + items + mirror into medicines + audit log
CREATE OR REPLACE FUNCTION public.create_doctor_prescription(
  target_patient_id uuid,
  diagnosis_text text DEFAULT NULL,
  notes_text text DEFAULT NULL,
  expiry_date date DEFAULT NULL,
  items jsonb DEFAULT '[]'::jsonb
)
RETURNS TABLE (
  id uuid,
  token text
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  new_rx_id uuid;
  new_rx_token text;
  doc_rec public.doctors%ROWTYPE;
  hosp_name text;
  hosp_city text;
  elem jsonb;
  idx int := 0;
  med_name text;
  med_strength text;
  med_dose text;
  med_freq text;
  med_duration text;
  med_instr text;
  client_ip text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_aal2() THEN
    RAISE EXCEPTION 'Two-step verification (TOTP) is required to issue prescriptions';
  END IF;

  IF NOT public.is_verified_doctor(auth.uid()) THEN
    RAISE EXCEPTION 'Only verified doctors can issue prescriptions';
  END IF;

  IF NOT public.has_active_grant(target_patient_id, 'medicines') THEN
    RAISE EXCEPTION 'You do not have active permission to prescribe for this patient';
  END IF;

  IF items IS NULL OR jsonb_typeof(items) <> 'array' OR jsonb_array_length(items) = 0 THEN
    RAISE EXCEPTION 'Add at least one medicine to issue a prescription';
  END IF;

  IF jsonb_array_length(items) > 30 THEN
    RAISE EXCEPTION 'Too many items in one prescription';
  END IF;

  SELECT * INTO doc_rec
  FROM public.doctors
  WHERE user_id = auth.uid()
    AND status = 'verified'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Verified doctor record not found';
  END IF;

  IF doc_rec.hospital_id IS NOT NULL THEN
    SELECT h.name, h.city
    INTO hosp_name, hosp_city
    FROM public.hospitals h
    WHERE h.id = doc_rec.hospital_id;
  END IF;

  INSERT INTO public.prescriptions (
    patient_id,
    doctor_id,
    doctor_user_id,
    hospital_id,
    diagnosis,
    notes,
    doctor_name,
    doctor_registration_no,
    hospital_name,
    hospital_city,
    expires_at
  )
  VALUES (
    target_patient_id,
    doc_rec.id,
    auth.uid(),
    doc_rec.hospital_id,
    NULLIF(trim(COALESCE(diagnosis_text, '')), ''),
    NULLIF(trim(COALESCE(notes_text, '')), ''),
    doc_rec.display_name,
    doc_rec.registration_no,
    hosp_name,
    hosp_city,
    expiry_date
  )
  RETURNING prescriptions.id, prescriptions.token
  INTO new_rx_id, new_rx_token;

  FOR elem IN SELECT * FROM jsonb_array_elements(items)
  LOOP
    med_name := trim(COALESCE(elem->>'medicine', ''));
    IF med_name = '' THEN
      RAISE EXCEPTION 'Each medicine row must include a medicine name';
    END IF;

    med_strength := NULLIF(trim(COALESCE(elem->>'strength', '')), '');
    med_dose := NULLIF(trim(COALESCE(elem->>'dose', '')), '');
    med_freq := NULLIF(trim(COALESCE(elem->>'frequency', '')), '');
    med_duration := NULLIF(trim(COALESCE(elem->>'duration', '')), '');
    med_instr := NULLIF(trim(COALESCE(elem->>'instructions', '')), '');

    INSERT INTO public.prescription_items (
      prescription_id,
      medicine,
      strength,
      dose,
      frequency,
      duration,
      instructions,
      sort_order
    )
    VALUES (
      new_rx_id,
      med_name,
      med_strength,
      med_dose,
      med_freq,
      med_duration,
      med_instr,
      idx
    );

    -- Mirror into patient's current medicines list for the Quick Summary coral strip
    INSERT INTO public.medicines (
      patient_id,
      name,
      dosage,
      frequency,
      started_date,
      prescribed_by_name,
      is_current,
      notes,
      recorded_by
    )
    VALUES (
      target_patient_id,
      med_name,
      NULLIF(concat_ws(' ', med_strength, med_dose), ''),
      NULLIF(concat_ws(' · ', med_freq, med_duration), ''),
      CURRENT_DATE,
      doc_rec.display_name,
      true,
      med_instr,
      auth.uid()
    );

    idx := idx + 1;
  END LOOP;

  client_ip := public.extract_request_ip();

  INSERT INTO public.audit_logs (user_id, patient_id, action, details, ip)
  VALUES (
    auth.uid(),
    target_patient_id,
    'prescription_created',
    jsonb_build_object(
      'prescription_id', new_rx_id,
      'item_count', idx,
      'actor_name', doc_rec.display_name,
      'actor_role', 'doctor',
      'hospital_name', hosp_name
    ),
    client_ip
  );

  RETURN QUERY SELECT new_rx_id, new_rx_token;
END;
$$;

REVOKE ALL ON FUNCTION public.create_doctor_prescription(uuid, text, text, date, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_doctor_prescription(uuid, text, text, date, jsonb) TO authenticated;

-- 8. Patient or Doctor RPC: Disable or expire a prescription
CREATE OR REPLACE FUNCTION public.disable_prescription(
  target_prescription_id uuid,
  next_status text DEFAULT 'disabled'
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  rx_rec public.prescriptions%ROWTYPE;
  can_patient boolean;
  can_doctor boolean;
  actor_name_val text;
  actor_role_val text;
  hosp_name_val text;
  client_ip text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF next_status NOT IN ('disabled', 'expired') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  SELECT * INTO rx_rec
  FROM public.prescriptions
  WHERE id = target_prescription_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Prescription not found';
  END IF;

  can_patient := public.can_access_patient_records(rx_rec.patient_id);
  can_doctor := (
    rx_rec.doctor_user_id = auth.uid()
    AND public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
  );

  IF NOT can_patient AND NOT can_doctor THEN
    RAISE EXCEPTION 'You are not allowed to disable this prescription';
  END IF;

  UPDATE public.prescriptions
  SET status = next_status::public.prescription_status,
      expires_at = CASE
        WHEN next_status = 'expired'
          THEN LEAST(COALESCE(expires_at, CURRENT_DATE), CURRENT_DATE)
        ELSE expires_at
      END,
      disabled_by = auth.uid(),
      disabled_at = now()
  WHERE id = target_prescription_id;

  SELECT p.role::text, p.full_name, h.name
  INTO actor_role_val, actor_name_val, hosp_name_val
  FROM public.profiles p
  LEFT JOIN public.hospitals h ON h.id = p.hospital_id
  WHERE p.id = auth.uid();

  IF actor_role_val = 'doctor' THEN
    actor_name_val := COALESCE(rx_rec.doctor_name, actor_name_val);
    hosp_name_val := COALESCE(rx_rec.hospital_name, hosp_name_val);
  END IF;

  client_ip := public.extract_request_ip();

  INSERT INTO public.audit_logs (user_id, patient_id, action, details, ip)
  VALUES (
    auth.uid(),
    rx_rec.patient_id,
    'prescription_disabled',
    jsonb_build_object(
      'prescription_id', rx_rec.id,
      'next_status', next_status,
      'actor_name', COALESCE(NULLIF(trim(actor_name_val), ''), 'User'),
      'actor_role', COALESCE(actor_role_val, 'patient'),
      'hospital_name', hosp_name_val
    ),
    client_ip
  );
END;
$$;

REVOKE ALL ON FUNCTION public.disable_prescription(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.disable_prescription(uuid, text) TO authenticated;

-- 9. PUBLIC RPC: get_public_prescription(input_token)
--    - No login required (anon + authenticated)
--    - Rate-limited per IP (30 lookups / 5 minutes)
--    - Logs every lookup in prescription_lookup_logs (+ audit_logs when found)
--    - Returns ONLY hospital, doctor, date, medicines table, instructions,
--      patient FIRST NAME and AGE only. NEVER universal_id, address, phone, DOB, or history.
CREATE OR REPLACE FUNCTION public.get_public_prescription(
  input_token text
)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  clean_token text;
  token_digest text;
  caller_ip text;
  recent_ip_count int;
  rx_rec public.prescriptions%ROWTYPE;
  pat_full_name text;
  pat_dob date;
  first_name text;
  age_years int;
  items_json jsonb;
BEGIN
  caller_ip := COALESCE(
    public.extract_request_ip(),
    'unknown'
  );

  clean_token := trim(COALESCE(input_token, ''));
  token_digest := encode(digest(clean_token, 'sha256'), 'hex');

  -- Per-IP rate limit: max 30 prescription lookups in 5 minutes
  SELECT count(*) INTO recent_ip_count
  FROM public.prescription_lookup_logs
  WHERE ip = caller_ip
    AND created_at >= (now() - interval '5 minutes');

  IF recent_ip_count >= 30 THEN
    INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
    VALUES (NULL, token_digest, caller_ip, 'rate_limited');

    RETURN jsonb_build_object(
      'found', false,
      'rate_limited', true,
      'reason', 'rate_limited'
    );
  END IF;

  IF clean_token = '' OR clean_token !~ '^rx_[0-9a-f]{32,64}$' THEN
    INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
    VALUES (NULL, token_digest, caller_ip, 'not_found');

    RETURN jsonb_build_object(
      'found', false,
      'rate_limited', false,
      'reason', 'not_found'
    );
  END IF;

  SELECT * INTO rx_rec
  FROM public.prescriptions
  WHERE token = clean_token
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
    VALUES (NULL, token_digest, caller_ip, 'not_found');

    RETURN jsonb_build_object(
      'found', false,
      'rate_limited', false,
      'reason', 'not_found'
    );
  END IF;

  IF rx_rec.status = 'disabled' THEN
    INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
    VALUES (rx_rec.id, token_digest, caller_ip, 'disabled');

    RETURN jsonb_build_object(
      'found', false,
      'rate_limited', false,
      'reason', 'disabled'
    );
  END IF;

  IF rx_rec.status = 'expired' OR (rx_rec.expires_at IS NOT NULL AND rx_rec.expires_at < CURRENT_DATE) THEN
    IF rx_rec.status = 'active' THEN
      UPDATE public.prescriptions
      SET status = 'expired'
      WHERE id = rx_rec.id;
    END IF;

    INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
    VALUES (rx_rec.id, token_digest, caller_ip, 'expired');

    RETURN jsonb_build_object(
      'found', false,
      'rate_limited', false,
      'reason', 'expired'
    );
  END IF;

  SELECT p.full_name, p.dob
  INTO pat_full_name, pat_dob
  FROM public.patients p
  WHERE p.id = rx_rec.patient_id
    AND p.is_active = true
  LIMIT 1;

  IF pat_full_name IS NULL THEN
    INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
    VALUES (rx_rec.id, token_digest, caller_ip, 'not_found');

    RETURN jsonb_build_object(
      'found', false,
      'rate_limited', false,
      'reason', 'not_found'
    );
  END IF;

  first_name := split_part(trim(pat_full_name), ' ', 1);
  age_years := CASE
    WHEN pat_dob IS NOT NULL THEN GREATEST(0, EXTRACT(YEAR FROM age(CURRENT_DATE, pat_dob))::int)
    ELSE NULL
  END;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', pi.id,
        'medicine', pi.medicine,
        'strength', pi.strength,
        'dose', pi.dose,
        'frequency', pi.frequency,
        'duration', pi.duration,
        'instructions', pi.instructions
      )
      ORDER BY pi.sort_order ASC, pi.created_at ASC
    ),
    '[]'::jsonb
  )
  INTO items_json
  FROM public.prescription_items pi
  WHERE pi.prescription_id = rx_rec.id;

  -- Log successful lookup
  INSERT INTO public.prescription_lookup_logs (prescription_id, token_hash, ip, outcome)
  VALUES (rx_rec.id, token_digest, caller_ip, 'found');

  INSERT INTO public.audit_logs (user_id, patient_id, action, details, ip)
  VALUES (
    NULL,
    rx_rec.patient_id,
    'prescription_public_lookup',
    jsonb_build_object(
      'prescription_id', rx_rec.id,
      'actor_name', 'Prescription Barcode Scan',
      'hospital_name', rx_rec.hospital_name
    ),
    caller_ip
  );

  -- Return ONLY allowed public fields (NO universal_id, address, phone, DOB, full name, or history)
  RETURN jsonb_build_object(
    'found', true,
    'rate_limited', false,
    'reason', 'ok',
    'hospital_name', rx_rec.hospital_name,
    'hospital_city', rx_rec.hospital_city,
    'doctor_name', rx_rec.doctor_name,
    'doctor_registration_no', rx_rec.doctor_registration_no,
    'issued_at', rx_rec.issued_at,
    'expires_at', rx_rec.expires_at,
    'diagnosis', rx_rec.diagnosis,
    'notes', rx_rec.notes,
    'patient_first_name', first_name,
    'patient_age_years', age_years,
    'items', items_json
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_prescription(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_prescription(text) TO anon, authenticated;

-- 10. Include structured prescriptions in get_patient_timeline(uuid)
CREATE OR REPLACE FUNCTION public.get_patient_timeline(target_patient_id uuid)
RETURNS TABLE (
  item_id uuid,
  item_type text,
  event_date date,
  title text,
  subtitle text,
  actor_name text,
  hospital_name text,
  condition_id uuid,
  file_id uuid,
  file_path text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  is_patient_side boolean;
  is_doctor_side boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  is_patient_side := public.can_access_patient_records(target_patient_id);
  is_doctor_side := (
    public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
    AND public.has_active_grant(target_patient_id, NULL)
  );

  IF NOT is_patient_side AND NOT is_doctor_side THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT * FROM (
    -- Visits
    SELECT
      v.id AS item_id,
      'visit'::text AS item_type,
      v.visit_date AS event_date,
      v.complaint AS title,
      NULLIF(concat_ws(' — ', NULLIF(v.diagnosis, ''), NULLIF(v.treatment, '')), '') AS subtitle,
      v.doctor_name AS actor_name,
      v.hospital_name AS hospital_name,
      v.condition_id AS condition_id,
      NULL::uuid AS file_id,
      NULL::text AS file_path,
      v.created_at AS created_at
    FROM public.visits v
    WHERE v.patient_id = target_patient_id
      AND (is_patient_side OR public.has_active_grant(target_patient_id, 'visits'))

    UNION ALL

    -- Structured Prescriptions
    SELECT
      pr.id AS item_id,
      'prescription'::text AS item_type,
      pr.issued_at::date AS event_date,
      COALESCE(NULLIF(pr.diagnosis, ''), 'Structured Prescription') AS title,
      (
        SELECT string_agg(pi.medicine, ', ' ORDER BY pi.sort_order ASC)
        FROM public.prescription_items pi
        WHERE pi.prescription_id = pr.id
      ) AS subtitle,
      pr.doctor_name AS actor_name,
      pr.hospital_name AS hospital_name,
      NULL::uuid AS condition_id,
      NULL::uuid AS file_id,
      NULL::text AS file_path,
      pr.created_at AS created_at
    FROM public.prescriptions pr
    WHERE pr.patient_id = target_patient_id
      AND (is_patient_side OR public.has_active_grant(target_patient_id, 'medicines'))

    UNION ALL

    -- Medicines
    SELECT
      m.id AS item_id,
      'prescription'::text AS item_type,
      COALESCE(m.started_date, m.created_at::date) AS event_date,
      concat_ws(' ', m.name, m.dosage) AS title,
      NULLIF(concat_ws(' · ', NULLIF(m.frequency, ''), NULLIF(m.notes, '')), '') AS subtitle,
      m.prescribed_by_name AS actor_name,
      NULL::text AS hospital_name,
      m.condition_id AS condition_id,
      NULL::uuid AS file_id,
      NULL::text AS file_path,
      m.created_at AS created_at
    FROM public.medicines m
    WHERE m.patient_id = target_patient_id
      AND (is_patient_side OR public.has_active_grant(target_patient_id, 'medicines'))

    UNION ALL

    -- Surgeries / Treatments
    SELECT
      s.id AS item_id,
      'treatment'::text AS item_type,
      COALESCE(s.surgery_date, s.created_at::date) AS event_date,
      s.procedure_name AS title,
      s.notes AS subtitle,
      s.surgeon_name AS actor_name,
      s.hospital_name AS hospital_name,
      NULL::uuid AS condition_id,
      NULL::uuid AS file_id,
      NULL::text AS file_path,
      s.created_at AS created_at
    FROM public.surgeries s
    WHERE s.patient_id = target_patient_id
      AND (is_patient_side OR public.has_active_grant(target_patient_id, 'surgeries'))

    UNION ALL

    -- Uploaded Tests, Scans, Prescriptions & Reports
    SELECT
      mf.id AS item_id,
      CASE
        WHEN mf.category = 'prescription' THEN 'prescription'
        WHEN mf.category IN ('lab_report', 'scan_xray') THEN 'test'
        WHEN mf.category IN ('discharge_summary', 'surgery_record') THEN 'treatment'
        ELSE 'file'
      END AS item_type,
      COALESCE(mf.report_date, mf.created_at::date) AS event_date,
      mf.title AS title,
      mf.notes AS subtitle,
      mf.doctor_name AS actor_name,
      h.name AS hospital_name,
      NULL::uuid AS condition_id,
      mf.id AS file_id,
      mf.file_path AS file_path,
      mf.created_at AS created_at
    FROM public.medical_files mf
    LEFT JOIN public.hospitals h ON h.id = mf.hospital_id
    WHERE mf.patient_id = target_patient_id
      AND mf.is_active = true
      AND (is_patient_side OR public.has_active_grant(target_patient_id, mf.category::text))

    UNION ALL

    -- Latest versions of clinical notes
    SELECT
      cn.id AS item_id,
      'note'::text AS item_type,
      cn.created_at::date AS event_date,
      'Clinical note'::text AS title,
      cn.body AS subtitle,
      cn.author_name AS actor_name,
      NULL::text AS hospital_name,
      cn.condition_id AS condition_id,
      NULL::uuid AS file_id,
      NULL::text AS file_path,
      cn.created_at AS created_at
    FROM public.clinical_notes cn
    WHERE cn.patient_id = target_patient_id
      AND cn.is_latest = true
      AND (is_patient_side OR public.has_active_grant(target_patient_id, 'clinical_notes'))
  ) timeline_items
  ORDER BY event_date DESC, created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_patient_timeline(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_patient_timeline(uuid) TO authenticated;
