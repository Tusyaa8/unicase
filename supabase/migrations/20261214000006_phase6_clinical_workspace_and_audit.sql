-- ============================================================================
-- UniCase Phase 6 Migration:
--   - Fix Phase 5 Item 4: Clinical Summary Tables (allergies, conditions,
--     medicines, surgeries, vaccinations) with has_active_grant() RLS
--   - Phase 6 Tables: visits & versioned clinical_notes (append-only versions)
--   - Category-aliased has_active_grant() + Nurse Intake/Vitals isolation
--   - Doctor Care-Team Upload & Vitals INSERT policies (zero delete of patient data)
--   - Timeline RPC: get_patient_timeline(patient_id)
--   - Audit RPCs: log_record_access() & get_patient_audit_feed()
-- ============================================================================

-- ============================================================================
-- 1. Clinical Summary Tables (Fixing Phase 5 Item 4)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.allergies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  allergen text NOT NULL CHECK (char_length(trim(allergen)) BETWEEN 1 AND 160),
  reaction text,
  severity text NOT NULL DEFAULT 'moderate' CHECK (severity IN ('mild', 'moderate', 'severe')),
  noted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 160),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'controlled', 'resolved')),
  diagnosed_date date,
  notes text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  doctor_id uuid REFERENCES public.doctors(id) ON DELETE SET NULL,
  author_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  doctor_name text,
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  hospital_name text,
  condition_id uuid REFERENCES public.conditions(id) ON DELETE SET NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  complaint text NOT NULL CHECK (char_length(trim(complaint)) BETWEEN 1 AND 1000),
  diagnosis text,
  treatment text,
  follow_up_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  condition_id uuid REFERENCES public.conditions(id) ON DELETE SET NULL,
  visit_id uuid REFERENCES public.visits(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 160),
  dosage text,
  frequency text,
  started_date date,
  ended_date date,
  prescribed_by_name text,
  is_current boolean NOT NULL DEFAULT true,
  notes text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.surgeries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  procedure_name text NOT NULL CHECK (char_length(trim(procedure_name)) BETWEEN 1 AND 200),
  surgery_date date,
  hospital_name text,
  surgeon_name text,
  notes text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.vaccinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  vaccine_name text NOT NULL CHECK (char_length(trim(vaccine_name)) BETWEEN 1 AND 160),
  dose_label text,
  given_date date,
  hospital_name text,
  notes text,
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Versioned clinical_notes: shared record, nobody rewrites another person's note,
-- edits insert a new row referencing parent_note_id.
CREATE TABLE IF NOT EXISTS public.clinical_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT DEFAULT auth.uid(),
  author_role public.user_role NOT NULL DEFAULT 'doctor',
  author_name text NOT NULL DEFAULT '',
  visit_id uuid REFERENCES public.visits(id) ON DELETE SET NULL,
  condition_id uuid REFERENCES public.conditions(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 5000),
  parent_note_id uuid REFERENCES public.clinical_notes(id) ON DELETE RESTRICT,
  root_note_id uuid,
  version int NOT NULL DEFAULT 1 CHECK (version >= 1),
  is_latest boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes on all foreign keys
CREATE INDEX IF NOT EXISTS idx_allergies_patient_id ON public.allergies(patient_id);
CREATE INDEX IF NOT EXISTS idx_allergies_noted_by ON public.allergies(noted_by);

CREATE INDEX IF NOT EXISTS idx_conditions_patient_id ON public.conditions(patient_id);
CREATE INDEX IF NOT EXISTS idx_conditions_recorded_by ON public.conditions(recorded_by);

CREATE INDEX IF NOT EXISTS idx_visits_patient_id ON public.visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_visits_doctor_id ON public.visits(doctor_id);
CREATE INDEX IF NOT EXISTS idx_visits_author_user_id ON public.visits(author_user_id);
CREATE INDEX IF NOT EXISTS idx_visits_hospital_id ON public.visits(hospital_id);
CREATE INDEX IF NOT EXISTS idx_visits_condition_id ON public.visits(condition_id);
CREATE INDEX IF NOT EXISTS idx_visits_visit_date ON public.visits(visit_date);

CREATE INDEX IF NOT EXISTS idx_medicines_patient_id ON public.medicines(patient_id);
CREATE INDEX IF NOT EXISTS idx_medicines_condition_id ON public.medicines(condition_id);
CREATE INDEX IF NOT EXISTS idx_medicines_visit_id ON public.medicines(visit_id);
CREATE INDEX IF NOT EXISTS idx_medicines_recorded_by ON public.medicines(recorded_by);

CREATE INDEX IF NOT EXISTS idx_surgeries_patient_id ON public.surgeries(patient_id);
CREATE INDEX IF NOT EXISTS idx_surgeries_recorded_by ON public.surgeries(recorded_by);

CREATE INDEX IF NOT EXISTS idx_vaccinations_patient_id ON public.vaccinations(patient_id);
CREATE INDEX IF NOT EXISTS idx_vaccinations_recorded_by ON public.vaccinations(recorded_by);

CREATE INDEX IF NOT EXISTS idx_clinical_notes_patient_id ON public.clinical_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_author_id ON public.clinical_notes(author_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_visit_id ON public.clinical_notes(visit_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_condition_id ON public.clinical_notes(condition_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_parent_note_id ON public.clinical_notes(parent_note_id);
CREATE INDEX IF NOT EXISTS idx_clinical_notes_root_note_id ON public.clinical_notes(root_note_id);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_allergies_updated_at ON public.allergies;
CREATE TRIGGER trg_allergies_updated_at
  BEFORE UPDATE ON public.allergies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_conditions_updated_at ON public.conditions;
CREATE TRIGGER trg_conditions_updated_at
  BEFORE UPDATE ON public.conditions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_visits_updated_at ON public.visits;
CREATE TRIGGER trg_visits_updated_at
  BEFORE UPDATE ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_medicines_updated_at ON public.medicines;
CREATE TRIGGER trg_medicines_updated_at
  BEFORE UPDATE ON public.medicines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_surgeries_updated_at ON public.surgeries;
CREATE TRIGGER trg_surgeries_updated_at
  BEFORE UPDATE ON public.surgeries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_vaccinations_updated_at ON public.vaccinations;
CREATE TRIGGER trg_vaccinations_updated_at
  BEFORE UPDATE ON public.vaccinations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_clinical_notes_updated_at ON public.clinical_notes;
CREATE TRIGGER trg_clinical_notes_updated_at
  BEFORE UPDATE ON public.clinical_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. Triggers for visits & Versioned clinical_notes Immutability
-- ============================================================================

CREATE OR REPLACE FUNCTION public.visits_populate_author()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  doc_id uuid;
  doc_name text;
  hosp_id uuid;
  hosp_name text;
BEGIN
  NEW.author_user_id := COALESCE(auth.uid(), NEW.author_user_id);

  SELECT d.id, d.display_name, d.hospital_id, h.name
  INTO doc_id, doc_name, hosp_id, hosp_name
  FROM public.doctors d
  LEFT JOIN public.hospitals h ON h.id = d.hospital_id
  WHERE d.user_id = NEW.author_user_id
  LIMIT 1;

  IF doc_id IS NOT NULL THEN
    NEW.doctor_id := COALESCE(NEW.doctor_id, doc_id);
    NEW.doctor_name := COALESCE(NULLIF(trim(NEW.doctor_name), ''), doc_name);
    NEW.hospital_id := COALESCE(NEW.hospital_id, hosp_id);
    NEW.hospital_name := COALESCE(NULLIF(trim(NEW.hospital_name), ''), hosp_name);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_visits_populate_author ON public.visits;
CREATE TRIGGER trg_visits_populate_author
  BEFORE INSERT ON public.visits
  FOR EACH ROW EXECUTE FUNCTION public.visits_populate_author();

CREATE OR REPLACE FUNCTION public.clinical_notes_version_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  parent_rec public.clinical_notes%ROWTYPE;
  resolved_name text;
  resolved_role public.user_role;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.author_id := auth.uid();
  END IF;

  SELECT p.role, p.full_name
  INTO resolved_role, resolved_name
  FROM public.profiles p
  WHERE p.id = NEW.author_id;

  IF resolved_role = 'doctor' THEN
    SELECT COALESCE(d.display_name, resolved_name)
    INTO resolved_name
    FROM public.doctors d
    WHERE d.user_id = NEW.author_id;
  END IF;

  NEW.author_role := COALESCE(resolved_role, NEW.author_role, 'doctor');
  NEW.author_name := COALESCE(NULLIF(trim(resolved_name), ''), 'Doctor');
  NEW.is_latest := true;

  IF NEW.parent_note_id IS NOT NULL THEN
    SELECT * INTO parent_rec
    FROM public.clinical_notes
    WHERE id = NEW.parent_note_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Parent note not found';
    END IF;

    IF parent_rec.patient_id <> NEW.patient_id THEN
      RAISE EXCEPTION 'Edited note version must belong to the same patient';
    END IF;

    IF parent_rec.author_id <> NEW.author_id THEN
      RAISE EXCEPTION 'Nobody can rewrite another person''s clinical note';
    END IF;

    NEW.root_note_id := COALESCE(parent_rec.root_note_id, parent_rec.id);
    NEW.version := parent_rec.version + 1;
    NEW.visit_id := COALESCE(NEW.visit_id, parent_rec.visit_id);
    NEW.condition_id := COALESCE(NEW.condition_id, parent_rec.condition_id);
  ELSE
    NEW.root_note_id := COALESCE(NEW.root_note_id, NEW.id);
    NEW.version := 1;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clinical_notes_version_before_insert ON public.clinical_notes;
CREATE TRIGGER trg_clinical_notes_version_before_insert
  BEFORE INSERT ON public.clinical_notes
  FOR EACH ROW EXECUTE FUNCTION public.clinical_notes_version_before_insert();

CREATE OR REPLACE FUNCTION public.clinical_notes_mark_parent_superseded()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.parent_note_id IS NOT NULL THEN
    PERFORM set_config('unicase.note_version_update', '1', true);
    UPDATE public.clinical_notes
    SET is_latest = false
    WHERE id = NEW.parent_note_id
      AND is_latest = true;
    PERFORM set_config('unicase.note_version_update', '0', true);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clinical_notes_mark_parent_superseded ON public.clinical_notes;
CREATE TRIGGER trg_clinical_notes_mark_parent_superseded
  AFTER INSERT ON public.clinical_notes
  FOR EACH ROW EXECUTE FUNCTION public.clinical_notes_mark_parent_superseded();

CREATE OR REPLACE FUNCTION public.clinical_notes_block_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_setting('unicase.note_version_update', true) = '1'
     AND NEW.body IS NOT DISTINCT FROM OLD.body
     AND NEW.author_id IS NOT DISTINCT FROM OLD.author_id
     AND NEW.patient_id IS NOT DISTINCT FROM OLD.patient_id
     AND NEW.version IS NOT DISTINCT FROM OLD.version
     AND NEW.is_latest = false THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Clinical notes are append-only; edits must insert a new version';
END;
$$;

DROP TRIGGER IF EXISTS trg_clinical_notes_block_mutation ON public.clinical_notes;
CREATE TRIGGER trg_clinical_notes_block_mutation
  BEFORE UPDATE OR DELETE ON public.clinical_notes
  FOR EACH ROW EXECUTE FUNCTION public.clinical_notes_block_mutation();

REVOKE DELETE ON public.clinical_notes FROM PUBLIC, anon, authenticated;
REVOKE UPDATE ON public.clinical_notes FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 3. Category-Aliased has_active_grant() (Nurses locked to intake & vitals)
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
            -- Nurses are ALWAYS limited to intake card, allergy warnings, and vitals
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

-- ============================================================================
-- 4. Row Level Security on All Clinical Tables
-- ============================================================================

ALTER TABLE public.allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surgeries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_notes ENABLE ROW LEVEL SECURITY;

-- allergies (nurses can read intake allergy warnings; doctors with grant can read & add)
CREATE POLICY allergies_select_authorized
  ON public.allergies FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'allergies')
  );

CREATE POLICY allergies_insert_authorized
  ON public.allergies FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_access_patient_records(patient_id)
    OR (
      public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND public.has_active_grant(patient_id, 'allergies')
    )
  );

CREATE POLICY allergies_update_patient
  ON public.allergies FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY allergies_delete_patient
  ON public.allergies FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- conditions
CREATE POLICY conditions_select_authorized
  ON public.conditions FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'conditions')
  );

CREATE POLICY conditions_insert_authorized
  ON public.conditions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_access_patient_records(patient_id)
    OR (
      public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND public.has_active_grant(patient_id, 'conditions')
    )
  );

CREATE POLICY conditions_update_patient
  ON public.conditions FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY conditions_delete_patient
  ON public.conditions FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- medicines
CREATE POLICY medicines_select_authorized
  ON public.medicines FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'medicines')
  );

CREATE POLICY medicines_insert_authorized
  ON public.medicines FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_access_patient_records(patient_id)
    OR (
      public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND public.has_active_grant(patient_id, 'medicines')
    )
  );

CREATE POLICY medicines_update_patient
  ON public.medicines FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY medicines_delete_patient
  ON public.medicines FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- surgeries
CREATE POLICY surgeries_select_authorized
  ON public.surgeries FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'surgeries')
  );

CREATE POLICY surgeries_insert_authorized
  ON public.surgeries FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_access_patient_records(patient_id)
    OR (
      public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND public.has_active_grant(patient_id, 'surgeries')
    )
  );

CREATE POLICY surgeries_update_patient
  ON public.surgeries FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY surgeries_delete_patient
  ON public.surgeries FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- vaccinations
CREATE POLICY vaccinations_select_authorized
  ON public.vaccinations FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'vaccinations')
  );

CREATE POLICY vaccinations_insert_authorized
  ON public.vaccinations FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_access_patient_records(patient_id)
    OR (
      public.is_aal2()
      AND public.is_verified_doctor(auth.uid())
      AND public.has_active_grant(patient_id, 'vaccinations')
    )
  );

CREATE POLICY vaccinations_update_patient
  ON public.vaccinations FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY vaccinations_delete_patient
  ON public.vaccinations FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- visits (doctors with active grant + patient/guardian; NEVER nurses)
CREATE POLICY visits_select_authorized
  ON public.visits FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'visits')
  );

CREATE POLICY visits_insert_verified_doctor
  ON public.visits FOR INSERT
  TO authenticated
  WITH CHECK (
    author_user_id = auth.uid()
    AND public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
    AND public.has_active_grant(patient_id, 'visits')
  );

-- clinical_notes (shared record; doctors with active grant + patient/guardian; NEVER nurses)
CREATE POLICY clinical_notes_select_authorized
  ON public.clinical_notes FOR SELECT
  TO authenticated
  USING (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'clinical_notes')
  );

CREATE POLICY clinical_notes_insert_verified_doctor
  ON public.clinical_notes FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
    AND public.has_active_grant(patient_id, 'clinical_notes')
  );

-- ============================================================================
-- 5. Doctor / Nurse Action RLS Updates (Add Vitals & Doctor Upload File)
--    Doctors CANNOT update or delete patient-uploaded items.
-- ============================================================================

DROP POLICY IF EXISTS vitals_insert_patient_or_guardian ON public.vitals;
CREATE POLICY vitals_insert_authorized
  ON public.vitals FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_access_patient_records(patient_id)
    OR public.has_active_grant(patient_id, 'vitals')
  );

DROP POLICY IF EXISTS medical_files_insert_patient_or_guardian ON public.medical_files;
CREATE POLICY medical_files_insert_authorized
  ON public.medical_files FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND (
      public.can_access_patient_records(patient_id)
      OR (
        uploaded_by_role = 'doctor'
        AND public.is_aal2()
        AND public.is_verified_doctor(auth.uid())
        AND public.has_active_grant(patient_id, category::text)
      )
    )
  );

CREATE OR REPLACE FUNCTION public.can_upload_medical_file_path_v2(object_name text)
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

  IF public.can_access_patient_records(parsed_patient_id) THEN
    RETURN true;
  END IF;

  RETURN (
    public.is_aal2()
    AND public.is_verified_doctor(auth.uid())
    AND public.has_active_grant(parsed_patient_id, NULL)
  );
END;
$$;

DROP POLICY IF EXISTS storage_medical_files_insert ON storage.objects;
DROP POLICY IF EXISTS storage_medical_files_insert_authorized ON storage.objects;
CREATE POLICY storage_medical_files_insert_authorized
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'medical-files'
    AND public.can_upload_medical_file_path_v2(name)
  );

-- ============================================================================
-- 6. Phase 6 Timeline RPC (Visits, Treatments, Tests, Prescriptions, Notes)
-- ============================================================================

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

    -- Medicines / Prescriptions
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

-- ============================================================================
-- 7. Audit Log Recording RPC & Patient Audit Feed RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.log_record_access(
  target_patient_id uuid,
  event_action text,
  event_details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  allowed_actions CONSTANT text[] := ARRAY[
    'opened_patient_chart',
    'viewed_file',
    'downloaded_file',
    'added_visit_note',
    'added_clinical_note',
    'edited_clinical_note',
    'added_vitals',
    'uploaded_clinical_file',
    'added_medicine',
    'added_condition',
    'added_allergy',
    'denied_ungranted_view'
  ];
  headers_raw text;
  headers_json jsonb;
  client_ip text;
  actor_role_val text;
  actor_name_val text;
  hosp_name_val text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.can_access_patient_records(target_patient_id)
    OR public.is_verified_doctor(auth.uid())
    OR public.is_verified_nurse(auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Not authorized to log access for this patient';
  END IF;

  IF NOT (event_action = ANY(allowed_actions)) THEN
    RAISE EXCEPTION 'Unsupported audit action: %', event_action;
  END IF;

  -- Extract client IP cleanly if available in PostgREST request headers
  headers_raw := current_setting('request.headers', true);
  IF headers_raw IS NOT NULL AND headers_raw <> '' THEN
    BEGIN
      headers_json := headers_raw::jsonb;
      client_ip := COALESCE(
        NULLIF(trim(split_part(COALESCE(headers_json->>'x-forwarded-for', ''), ',', 1)), ''),
        NULLIF(trim(headers_json->>'x-real-ip'), '')
      );
    EXCEPTION WHEN OTHERS THEN
      client_ip := NULL;
    END;
  END IF;

  SELECT p.role::text, p.full_name, h.name
  INTO actor_role_val, actor_name_val, hosp_name_val
  FROM public.profiles p
  LEFT JOIN public.hospitals h ON h.id = p.hospital_id
  WHERE p.id = auth.uid();

  IF actor_role_val = 'doctor' THEN
    SELECT COALESCE(d.display_name, actor_name_val), COALESCE(h.name, hosp_name_val)
    INTO actor_name_val, hosp_name_val
    FROM public.doctors d
    LEFT JOIN public.hospitals h ON h.id = d.hospital_id
    WHERE d.user_id = auth.uid();
  ELSIF actor_role_val = 'nurse' THEN
    SELECT COALESCE(NULLIF(n.full_name, ''), actor_name_val), COALESCE(h.name, hosp_name_val)
    INTO actor_name_val, hosp_name_val
    FROM public.nurses n
    LEFT JOIN public.hospitals h ON h.id = n.hospital_id
    WHERE n.user_id = auth.uid();
  END IF;

  INSERT INTO public.audit_logs (user_id, patient_id, action, details, ip)
  VALUES (
    auth.uid(),
    target_patient_id,
    event_action,
    COALESCE(event_details, '{}'::jsonb) || jsonb_build_object(
      'actor_name', COALESCE(NULLIF(trim(actor_name_val), ''), 'User'),
      'actor_role', COALESCE(actor_role_val, 'patient'),
      'hospital_name', hosp_name_val
    ),
    client_ip
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_record_access(uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_record_access(uuid, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_patient_audit_feed(target_patient_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  action text,
  actor_name text,
  actor_role text,
  hospital_name text,
  details jsonb,
  ip text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.can_access_patient_records(target_patient_id)
    OR public.has_role(auth.uid(), 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Only the patient or approved guardian can view this access log';
  END IF;

  RETURN QUERY
  SELECT
    al.id,
    al.user_id,
    al.action,
    COALESCE(
      NULLIF(al.details->>'actor_name', ''),
      d.display_name,
      NULLIF(n.full_name, ''),
      NULLIF(p.full_name, ''),
      'Care Team'
    ) AS actor_name,
    COALESCE(
      NULLIF(al.details->>'actor_role', ''),
      p.role::text,
      'user'
    ) AS actor_role,
    COALESCE(
      NULLIF(al.details->>'hospital_name', ''),
      dh.name,
      nh.name,
      ph.name
    ) AS hospital_name,
    al.details,
    al.ip,
    al.created_at
  FROM public.audit_logs al
  LEFT JOIN public.profiles p ON p.id = al.user_id
  LEFT JOIN public.hospitals ph ON ph.id = p.hospital_id
  LEFT JOIN public.doctors d ON d.user_id = al.user_id
  LEFT JOIN public.hospitals dh ON dh.id = d.hospital_id
  LEFT JOIN public.nurses n ON n.user_id = al.user_id
  LEFT JOIN public.hospitals nh ON nh.id = n.hospital_id
  WHERE al.patient_id = target_patient_id
  ORDER BY al.created_at DESC
  LIMIT 200;
END;
$$;

REVOKE ALL ON FUNCTION public.get_patient_audit_feed(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_patient_audit_feed(uuid) TO authenticated;
