-- ============================================================================
-- UniCase Phase 3 Migration: Extended Registration Profile & Baseline Lists
-- Runs directly after 20261214000001_phase2_core_schema.sql
-- ============================================================================

-- 1. Extend public.patients with contact, language & birth registration fields
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone text,
  ADD COLUMN IF NOT EXISTS preferred_language text NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'ta')),
  ADD COLUMN IF NOT EXISTS birth_time time,
  ADD COLUMN IF NOT EXISTS birth_weight_kg numeric(5, 2)
    CHECK (birth_weight_kg IS NULL OR (birth_weight_kg > 0 AND birth_weight_kg <= 20)),
  ADD COLUMN IF NOT EXISTS place_of_birth_hospital_id uuid
    REFERENCES public.hospitals(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivery_type text,
  ADD COLUMN IF NOT EXISTS mother_name text,
  ADD COLUMN IF NOT EXISTS father_name text;

CREATE INDEX IF NOT EXISTS idx_patients_place_of_birth_hospital_id
  ON public.patients(place_of_birth_hospital_id);

-- ============================================================================
-- 2. Phase 3 Patient-Owned Baseline Tables
--    (patient_allergies, patient_conditions, patient_medicines,
--     patient_surgeries, patient_vaccinations)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.patient_allergies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  details text,
  date date,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  details text,
  date date,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  details text,
  date date,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_surgeries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  details text,
  date date,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.patient_vaccinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  details text,
  date date,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. Indexes on all Foreign Keys
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_patient_allergies_patient_id
  ON public.patient_allergies(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_allergies_created_by
  ON public.patient_allergies(created_by);

CREATE INDEX IF NOT EXISTS idx_patient_conditions_patient_id
  ON public.patient_conditions(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_conditions_created_by
  ON public.patient_conditions(created_by);

CREATE INDEX IF NOT EXISTS idx_patient_medicines_patient_id
  ON public.patient_medicines(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_medicines_created_by
  ON public.patient_medicines(created_by);

CREATE INDEX IF NOT EXISTS idx_patient_surgeries_patient_id
  ON public.patient_surgeries(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_surgeries_created_by
  ON public.patient_surgeries(created_by);

CREATE INDEX IF NOT EXISTS idx_patient_vaccinations_patient_id
  ON public.patient_vaccinations(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_vaccinations_created_by
  ON public.patient_vaccinations(created_by);

-- ============================================================================
-- 4. updated_at Triggers
-- ============================================================================

DROP TRIGGER IF EXISTS trg_patient_allergies_updated_at ON public.patient_allergies;
CREATE TRIGGER trg_patient_allergies_updated_at
  BEFORE UPDATE ON public.patient_allergies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_patient_conditions_updated_at ON public.patient_conditions;
CREATE TRIGGER trg_patient_conditions_updated_at
  BEFORE UPDATE ON public.patient_conditions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_patient_medicines_updated_at ON public.patient_medicines;
CREATE TRIGGER trg_patient_medicines_updated_at
  BEFORE UPDATE ON public.patient_medicines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_patient_surgeries_updated_at ON public.patient_surgeries;
CREATE TRIGGER trg_patient_surgeries_updated_at
  BEFORE UPDATE ON public.patient_surgeries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_patient_vaccinations_updated_at ON public.patient_vaccinations;
CREATE TRIGGER trg_patient_vaccinations_updated_at
  BEFORE UPDATE ON public.patient_vaccinations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. Row Level Security (Owner or Approved Guardian ONLY at Phase 3)
-- ============================================================================

ALTER TABLE public.patient_allergies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_surgeries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_vaccinations ENABLE ROW LEVEL SECURITY;

-- patient_allergies
CREATE POLICY patient_allergies_select_owner_or_guardian
  ON public.patient_allergies FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_allergies_insert_owner_or_guardian
  ON public.patient_allergies FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_allergies_update_owner_or_guardian
  ON public.patient_allergies FOR UPDATE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  )
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_allergies_delete_owner_or_guardian
  ON public.patient_allergies FOR DELETE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

-- patient_conditions
CREATE POLICY patient_conditions_select_owner_or_guardian
  ON public.patient_conditions FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_conditions_insert_owner_or_guardian
  ON public.patient_conditions FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_conditions_update_owner_or_guardian
  ON public.patient_conditions FOR UPDATE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  )
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_conditions_delete_owner_or_guardian
  ON public.patient_conditions FOR DELETE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

-- patient_medicines
CREATE POLICY patient_medicines_select_owner_or_guardian
  ON public.patient_medicines FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_medicines_insert_owner_or_guardian
  ON public.patient_medicines FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_medicines_update_owner_or_guardian
  ON public.patient_medicines FOR UPDATE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  )
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_medicines_delete_owner_or_guardian
  ON public.patient_medicines FOR DELETE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

-- patient_surgeries
CREATE POLICY patient_surgeries_select_owner_or_guardian
  ON public.patient_surgeries FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_surgeries_insert_owner_or_guardian
  ON public.patient_surgeries FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_surgeries_update_owner_or_guardian
  ON public.patient_surgeries FOR UPDATE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  )
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_surgeries_delete_owner_or_guardian
  ON public.patient_surgeries FOR DELETE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

-- patient_vaccinations
CREATE POLICY patient_vaccinations_select_owner_or_guardian
  ON public.patient_vaccinations FOR SELECT
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_vaccinations_insert_owner_or_guardian
  ON public.patient_vaccinations FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_vaccinations_update_owner_or_guardian
  ON public.patient_vaccinations FOR UPDATE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  )
  WITH CHECK (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );

CREATE POLICY patient_vaccinations_delete_owner_or_guardian
  ON public.patient_vaccinations FOR DELETE
  TO authenticated
  USING (
    public.is_patient_owner(patient_id)
    OR public.is_guardian_of(patient_id)
  );
