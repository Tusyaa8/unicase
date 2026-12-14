-- ============================================================================
-- UniCase Phase 2 Migration: Core Schema, Universal ID, Auth Triggers & RLS
-- ============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Enums
CREATE TYPE public.user_role AS ENUM (
  'patient',
  'guardian',
  'doctor',
  'nurse',
  'hospital_admin',
  'super_admin'
);

CREATE TYPE public.doctor_status AS ENUM (
  'pending',
  'verified',
  'suspended'
);

CREATE TYPE public.link_status AS ENUM (
  'pending',
  'approved',
  'revoked'
);

-- 3. Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 4. Tables
-- ============================================================================

-- Hospitals
CREATE TABLE public.hospitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  address text,
  phone text,
  registration_no text UNIQUE,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'patient',
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  full_name text NOT NULL DEFAULT '',
  phone text,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Doctors (user_id nullable ONLY for demo rows)
CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  display_name text NOT NULL,
  registration_no text NOT NULL UNIQUE,
  council text NOT NULL,
  specialty text NOT NULL,
  status public.doctor_status NOT NULL DEFAULT 'pending',
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT doctors_user_id_required_unless_demo CHECK (is_demo = true OR user_id IS NOT NULL)
);

-- Doctor <-> Hospital links
CREATE TABLE public.doctor_hospitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (doctor_id, hospital_id)
);

-- Nurses
CREATE TABLE public.nurses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  hospital_id uuid NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Patients (never hard-deleted; use is_active = false)
CREATE TABLE public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  universal_id text NOT NULL UNIQUE,
  owner_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  guardian_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  dob date NOT NULL,
  gender text,
  blood_group text,
  height_cm numeric(5, 2),
  weight_kg numeric(5, 2),
  address text,
  primary_hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  primary_doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  is_minor boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Guardian Links
CREATE TABLE public.guardian_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  guardian_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  relation text NOT NULL,
  can_approve_access boolean NOT NULL DEFAULT false,
  status public.link_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, guardian_user_id)
);

-- Issued Universal IDs (permanent register so an ID is never reused)
CREATE TABLE public.issued_universal_ids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  universal_id text NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Audit Logs (append-only)
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. Indexes on all foreign keys and patients.universal_id
-- ============================================================================

CREATE INDEX idx_profiles_hospital_id ON public.profiles(hospital_id);
CREATE INDEX idx_doctors_user_id ON public.doctors(user_id);
CREATE INDEX idx_doctors_verified_by ON public.doctors(verified_by);
CREATE INDEX idx_doctor_hospitals_doctor_id ON public.doctor_hospitals(doctor_id);
CREATE INDEX idx_doctor_hospitals_hospital_id ON public.doctor_hospitals(hospital_id);
CREATE INDEX idx_nurses_user_id ON public.nurses(user_id);
CREATE INDEX idx_nurses_hospital_id ON public.nurses(hospital_id);
CREATE UNIQUE INDEX idx_patients_universal_id ON public.patients(universal_id);
CREATE INDEX idx_patients_owner_user_id ON public.patients(owner_user_id);
CREATE INDEX idx_patients_guardian_user_id ON public.patients(guardian_user_id);
CREATE INDEX idx_patients_primary_hospital_id ON public.patients(primary_hospital_id);
CREATE INDEX idx_patients_primary_doctor_id ON public.patients(primary_doctor_id);
CREATE INDEX idx_guardian_links_patient_id ON public.guardian_links(patient_id);
CREATE INDEX idx_guardian_links_guardian_user_id ON public.guardian_links(guardian_user_id);
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_patient_id ON public.audit_logs(patient_id);

-- ============================================================================
-- 6. SECURITY DEFINER Helper Functions (non-recursive RLS support)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.has_role(uid uuid, check_role public.user_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = uid
      AND role = check_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_hospital_admin_of(uid uuid, target_hospital_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = uid
      AND role = 'hospital_admin'
      AND hospital_id = target_hospital_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_verified_doctor(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctors
    WHERE user_id = uid
      AND status = 'verified'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_guardian_of(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.guardian_links
    WHERE patient_id = target_patient_id
      AND guardian_user_id = auth.uid()
      AND status = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_patient_owner(target_patient_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.patients
    WHERE id = target_patient_id
      AND owner_user_id = auth.uid()
  );
$$;

-- ============================================================================
-- 7. Universal ID Generation, Validation & Patient Protections
-- ============================================================================

CREATE OR REPLACE FUNCTION public.validate_universal_id(input_id text)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  alphabet CONSTANT text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  weights CONSTANT int[] := ARRAY[1, 3, 5, 7, 11, 13, 17, 19];
  normalized text;
  core text;
  expected_check text;
  actual_check text;
  total int := 0;
  char_val int;
  i int;
BEGIN
  IF input_id IS NULL THEN
    RETURN false;
  END IF;

  normalized := upper(trim(input_id));

  IF normalized !~ '^UCN-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]$' THEN
    RETURN false;
  END IF;

  core := substr(normalized, 5, 4) || substr(normalized, 10, 4);
  actual_check := substr(normalized, 15, 1);

  FOR i IN 1..8 LOOP
    char_val := strpos(alphabet, substr(core, i, 1)) - 1;
    IF char_val < 0 THEN
      RETURN false;
    END IF;
    total := total + (char_val * weights[i]);
  END LOOP;

  expected_check := substr(alphabet, (total % 32) + 1, 1);
  RETURN actual_check = expected_check;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_universal_id()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  alphabet CONSTANT text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  weights CONSTANT int[] := ARRAY[1, 3, 5, 7, 11, 13, 17, 19];
  rand_bytes bytea;
  raw8 text;
  idx int;
  total int;
  check_char text;
  candidate text;
  inserted_id text;
  i int;
BEGIN
  LOOP
    rand_bytes := gen_random_bytes(8);
    raw8 := '';
    total := 0;

    FOR i IN 0..7 LOOP
      idx := (get_byte(rand_bytes, i) % 32);
      raw8 := raw8 || substr(alphabet, idx + 1, 1);
      total := total + (idx * weights[i + 1]);
    END LOOP;

    check_char := substr(alphabet, (total % 32) + 1, 1);
    candidate := 'UCN-' || substr(raw8, 1, 4) || '-' || substr(raw8, 5, 4) || '-' || check_char;

    INSERT INTO public.issued_universal_ids (universal_id)
    VALUES (candidate)
    ON CONFLICT (universal_id) DO NOTHING
    RETURNING universal_id INTO inserted_id;

    IF inserted_id IS NOT NULL THEN
      RETURN inserted_id;
    END IF;
  END LOOP;
END;
$$;

-- Server-only execution for generate_universal_id()
REVOKE ALL ON FUNCTION public.generate_universal_id() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.patients_set_universal_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
BEGIN
  NEW.universal_id := public.generate_universal_id();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.patients_set_universal_id() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.patients_block_universal_id_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.universal_id IS DISTINCT FROM OLD.universal_id THEN
    RAISE EXCEPTION 'universal_id cannot be changed once issued';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.patients_block_hard_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'Patient records cannot be hard-deleted; set is_active = false instead';
END;
$$;

-- ============================================================================
-- 8. Auth, Role & Audit Integrity Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  chosen_role text;
  safe_role public.user_role := 'patient';
  chosen_lang text;
BEGIN
  chosen_role := COALESCE(NEW.raw_user_meta_data->>'role', 'patient');
  IF chosen_role = 'guardian' THEN
    safe_role := 'guardian';
  ELSE
    safe_role := 'patient';
  END IF;

  chosen_lang := CASE
    WHEN NEW.raw_user_meta_data->>'language' = 'ta' THEN 'ta'
    ELSE 'en'
  END;

  INSERT INTO public.profiles (id, role, full_name, phone, language)
  VALUES (
    NEW.id,
    safe_role,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'phone',
    chosen_lang
  );

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.profiles_protect_role_and_hospital()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role)
     OR (NEW.hospital_id IS DISTINCT FROM OLD.hospital_id) THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
      RAISE EXCEPTION 'Only a super_admin can change user roles or hospital assignments';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.doctors_protect_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (NEW.status IS DISTINCT FROM OLD.status)
     OR (NEW.verified_by IS DISTINCT FROM OLD.verified_by)
     OR (NEW.verified_at IS DISTINCT FROM OLD.verified_at)
     OR (NEW.is_demo IS DISTINCT FROM OLD.is_demo) THEN
    IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
      RAISE EXCEPTION 'Only a super_admin can change doctor verification status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.audit_logs_immutable()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted';
END;
$$;

-- Attach updated_at triggers on all tables
CREATE TRIGGER trg_hospitals_updated_at
  BEFORE UPDATE ON public.hospitals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_doctors_updated_at
  BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_doctor_hospitals_updated_at
  BEFORE UPDATE ON public.doctor_hospitals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_nurses_updated_at
  BEFORE UPDATE ON public.nurses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_guardian_links_updated_at
  BEFORE UPDATE ON public.guardian_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_issued_universal_ids_updated_at
  BEFORE UPDATE ON public.issued_universal_ids
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_audit_logs_updated_at
  BEFORE UPDATE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Attach domain triggers
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER trg_profiles_protect_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_protect_role_and_hospital();

CREATE TRIGGER trg_doctors_protect_verification
  BEFORE UPDATE ON public.doctors
  FOR EACH ROW EXECUTE FUNCTION public.doctors_protect_verification();

CREATE TRIGGER trg_patients_set_universal_id
  BEFORE INSERT ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.patients_set_universal_id();

CREATE TRIGGER trg_patients_block_universal_id_update
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.patients_block_universal_id_update();

CREATE TRIGGER trg_patients_block_hard_delete
  BEFORE DELETE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.patients_block_hard_delete();

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.audit_logs_immutable();

-- ============================================================================
-- 9. Verified Doctors Directory View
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
  h.city AS hospital_city,
  h.state AS hospital_state
FROM public.doctors d
LEFT JOIN public.doctor_hospitals dh ON dh.doctor_id = d.id
LEFT JOIN public.hospitals h ON h.id = dh.hospital_id
WHERE d.status = 'verified';

REVOKE ALL ON public.verified_doctors_view FROM PUBLIC, anon;
GRANT SELECT ON public.verified_doctors_view TO authenticated;

-- ============================================================================
-- 10. Row Level Security (Enabled on EVERY table)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nurses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardian_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issued_universal_ids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- profiles
CREATE POLICY profiles_select_own
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY profiles_select_super_admin
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY profiles_update_own
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY profiles_update_super_admin
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (true);

-- hospitals
CREATE POLICY hospitals_select_authenticated
  ON public.hospitals FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY hospitals_insert_super_admin
  ON public.hospitals FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY hospitals_update_admin
  ON public.hospitals FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), id)
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), id)
  );

CREATE POLICY hospitals_delete_super_admin
  ON public.hospitals FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

-- doctor_hospitals
CREATE POLICY doctor_hospitals_select_authenticated
  ON public.doctor_hospitals FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY doctor_hospitals_insert_admin
  ON public.doctor_hospitals FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

CREATE POLICY doctor_hospitals_update_admin
  ON public.doctor_hospitals FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

CREATE POLICY doctor_hospitals_delete_admin
  ON public.doctor_hospitals FOR DELETE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

-- doctors (logged-in users use verified_doctors_view; own row or super_admin here)
CREATE POLICY doctors_select_own_or_super_admin
  ON public.doctors FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
  );

CREATE POLICY doctors_insert_own_or_super_admin
  ON public.doctors FOR INSERT
  TO authenticated
  WITH CHECK (
    (user_id = auth.uid() AND status = 'pending' AND is_demo = false)
    OR public.has_role(auth.uid(), 'super_admin')
  );

CREATE POLICY doctors_update_own_or_super_admin
  ON public.doctors FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
  )
  WITH CHECK (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
  );

CREATE POLICY doctors_delete_super_admin
  ON public.doctors FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'));

-- nurses
CREATE POLICY nurses_select_own_or_admin
  ON public.nurses FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
    OR public.has_role(auth.uid(), 'super_admin')
  );

CREATE POLICY nurses_insert_admin
  ON public.nurses FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

CREATE POLICY nurses_update_admin
  ON public.nurses FOR UPDATE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

CREATE POLICY nurses_delete_admin
  ON public.nurses FOR DELETE
  TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
    OR public.is_hospital_admin_of(auth.uid(), hospital_id)
  );

-- patients (owner + approved guardian only; no doctor/nurse policies yet; no hard-delete)
CREATE POLICY patients_select_owner_or_guardian
  ON public.patients FOR SELECT
  TO authenticated
  USING (
    owner_user_id = auth.uid()
    OR public.is_guardian_of(id)
  );

CREATE POLICY patients_insert_owner
  ON public.patients FOR INSERT
  TO authenticated
  WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY patients_update_owner
  ON public.patients FOR UPDATE
  TO authenticated
  USING (owner_user_id = auth.uid())
  WITH CHECK (owner_user_id = auth.uid());

REVOKE DELETE ON public.patients FROM PUBLIC, anon, authenticated;

-- guardian_links
CREATE POLICY guardian_links_select_owner_or_guardian
  ON public.guardian_links FOR SELECT
  TO authenticated
  USING (
    guardian_user_id = auth.uid()
    OR public.is_patient_owner(patient_id)
  );

CREATE POLICY guardian_links_insert_owner_or_pending_guardian
  ON public.guardian_links FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR (
      guardian_user_id = auth.uid()
      AND status = 'pending'
      AND can_approve_access = false
    )
  );

CREATE POLICY guardian_links_update_owner_only
  ON public.guardian_links FOR UPDATE
  TO authenticated
  USING (public.is_patient_owner(patient_id))
  WITH CHECK (public.is_patient_owner(patient_id));

CREATE POLICY guardian_links_delete_owner_only
  ON public.guardian_links FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- issued_universal_ids (server-only via SECURITY DEFINER)
REVOKE ALL ON public.issued_universal_ids FROM PUBLIC, anon, authenticated;

-- audit_logs (append-only)
CREATE POLICY audit_logs_insert_own
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY audit_logs_select_patient_owner_or_super_admin
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.has_role(auth.uid(), 'super_admin')
  );

REVOKE UPDATE, DELETE ON public.audit_logs FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 11. Seed Demo Data (5 Demo Hospitals, 15 Verified Demo Doctors + Links)
-- ============================================================================

WITH seeded_hospitals AS (
  INSERT INTO public.hospitals (name, city, state, address, phone, registration_no, is_demo)
  VALUES
    ('Demo City General Hospital (Demo)', 'Chennai', 'Tamil Nadu', '10 Demo Anna Salai', '044-0000-0001', 'DEMO-HOSP-01', true),
    ('Demo Metro Care Hospital (Demo)', 'Coimbatore', 'Tamil Nadu', '22 Demo Avinashi Road', '0422-0000-0002', 'DEMO-HOSP-02', true),
    ('Demo Green Valley Clinic (Demo)', 'Madurai', 'Tamil Nadu', '14 Demo Bypass Road', '0452-0000-0003', 'DEMO-HOSP-03', true),
    ('Demo Riverside Medical Centre (Demo)', 'Tiruchirappalli', 'Tamil Nadu', '8 Demo Cantonment Road', '0431-0000-0004', 'DEMO-HOSP-04', true),
    ('Demo Sunrise Children''s Hospital (Demo)', 'Salem', 'Tamil Nadu', '5 Demo Five Roads', '0427-0000-0005', 'DEMO-HOSP-05', true)
  RETURNING id, registration_no
),
doctor_seed (display_name, registration_no, council, specialty, hospital_reg) AS (
  VALUES
    ('Dr. Demo Priya (Demo)', 'DEMO-0001', 'Demo Medical Council', 'General Medicine', 'DEMO-HOSP-01'),
    ('Dr. Demo Karthik (Demo)', 'DEMO-0002', 'Demo Medical Council', 'Cardiology', 'DEMO-HOSP-01'),
    ('Dr. Demo Ananya (Demo)', 'DEMO-0003', 'Demo Medical Council', 'Pediatrics', 'DEMO-HOSP-01'),
    ('Dr. Demo Rajesh (Demo)', 'DEMO-0004', 'Demo Medical Council', 'Orthopedics', 'DEMO-HOSP-02'),
    ('Dr. Demo Meenakshi (Demo)', 'DEMO-0005', 'Demo Medical Council', 'Gynecology', 'DEMO-HOSP-02'),
    ('Dr. Demo Suresh (Demo)', 'DEMO-0006', 'Demo Medical Council', 'ENT', 'DEMO-HOSP-02'),
    ('Dr. Demo Kavitha (Demo)', 'DEMO-0007', 'Demo Medical Council', 'Dermatology', 'DEMO-HOSP-03'),
    ('Dr. Demo Arun (Demo)', 'DEMO-0008', 'Demo Medical Council', 'Diabetology', 'DEMO-HOSP-03'),
    ('Dr. Demo Divya (Demo)', 'DEMO-0009', 'Demo Medical Council', 'Neurology', 'DEMO-HOSP-03'),
    ('Dr. Demo Vikram (Demo)', 'DEMO-0010', 'Demo Medical Council', 'Ophthalmology', 'DEMO-HOSP-04'),
    ('Dr. Demo Lakshmi (Demo)', 'DEMO-0011', 'Demo Medical Council', 'General Medicine', 'DEMO-HOSP-04'),
    ('Dr. Demo Arjun (Demo)', 'DEMO-0012', 'Demo Medical Council', 'Cardiology', 'DEMO-HOSP-04'),
    ('Dr. Demo Nithya (Demo)', 'DEMO-0013', 'Demo Medical Council', 'Pediatrics', 'DEMO-HOSP-05'),
    ('Dr. Demo Mohan (Demo)', 'DEMO-0014', 'Demo Medical Council', 'Diabetology', 'DEMO-HOSP-05'),
    ('Dr. Demo Revathi (Demo)', 'DEMO-0015', 'Demo Medical Council', 'Gynecology', 'DEMO-HOSP-05')
),
inserted_doctors AS (
  INSERT INTO public.doctors (user_id, display_name, registration_no, council, specialty, status, verified_at, is_demo)
  SELECT NULL, ds.display_name, ds.registration_no, ds.council, ds.specialty, 'verified', now(), true
  FROM doctor_seed ds
  RETURNING id, registration_no
)
INSERT INTO public.doctor_hospitals (doctor_id, hospital_id)
SELECT idoc.id, sh.id
FROM inserted_doctors idoc
JOIN doctor_seed ds ON ds.registration_no = idoc.registration_no
JOIN seeded_hospitals sh ON sh.registration_no = ds.hospital_reg;
