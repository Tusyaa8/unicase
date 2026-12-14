-- ============================================================================
-- UniCase Phase 4 Migration: Medical Files, Family History, Vitals & Storage
-- ============================================================================

-- 1. Enum for medical file categories
CREATE TYPE public.file_category AS ENUM (
  'prescription',
  'lab_report',
  'scan_xray',
  'discharge_summary',
  'vaccination',
  'surgery_record',
  'allergy_record',
  'insurance',
  'other'
);

-- 2. SECURITY DEFINER access helpers (owner or approved guardian)
CREATE OR REPLACE FUNCTION public.can_access_patient_records(target_patient_id uuid)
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
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_medical_file_path(object_name text)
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
  RETURN public.can_access_patient_records(parsed_patient_id);
END;
$$;

-- ============================================================================
-- 3. Tables
-- ============================================================================

CREATE TABLE public.medical_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  uploaded_by_role public.user_role NOT NULL DEFAULT 'patient',
  category public.file_category NOT NULL DEFAULT 'other',
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  report_date date,
  hospital_id uuid REFERENCES public.hospitals(id) ON DELETE SET NULL,
  doctor_name text,
  tags text[] NOT NULL DEFAULT '{}'::text[],
  notes text,
  file_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 52428800),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.family_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  relation text NOT NULL CHECK (char_length(trim(relation)) BETWEEN 1 AND 80),
  condition text NOT NULL CHECK (char_length(trim(condition)) BETWEEN 1 AND 120),
  onset_age int CHECK (onset_age IS NULL OR (onset_age >= 0 AND onset_age <= 120)),
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.vitals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE RESTRICT,
  date date NOT NULL DEFAULT CURRENT_DATE,
  bp_systolic int CHECK (bp_systolic IS NULL OR (bp_systolic BETWEEN 40 AND 300)),
  bp_diastolic int CHECK (bp_diastolic IS NULL OR (bp_diastolic BETWEEN 20 AND 200)),
  pulse int CHECK (pulse IS NULL OR (pulse BETWEEN 20 AND 250)),
  temperature numeric(4, 1) CHECK (temperature IS NULL OR (temperature BETWEEN 30.0 AND 45.0)),
  height_cm numeric(5, 2) CHECK (height_cm IS NULL OR (height_cm BETWEEN 30 AND 250)),
  weight_kg numeric(5, 2) CHECK (weight_kg IS NULL OR (weight_kg BETWEEN 1 AND 300)),
  recorded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. Indexes
-- ============================================================================

CREATE INDEX idx_medical_files_patient_id ON public.medical_files(patient_id);
CREATE INDEX idx_medical_files_uploaded_by ON public.medical_files(uploaded_by);
CREATE INDEX idx_medical_files_hospital_id ON public.medical_files(hospital_id);
CREATE INDEX idx_medical_files_category ON public.medical_files(category);
CREATE INDEX idx_medical_files_report_date ON public.medical_files(report_date);

CREATE INDEX idx_family_history_patient_id ON public.family_history(patient_id);
CREATE INDEX idx_family_history_created_by ON public.family_history(created_by);

CREATE INDEX idx_vitals_patient_id ON public.vitals(patient_id);
CREATE INDEX idx_vitals_recorded_by ON public.vitals(recorded_by);
CREATE INDEX idx_vitals_date ON public.vitals(date);

-- ============================================================================
-- 5. Server-side File Validation & updated_at Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.medical_files_validate_row()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  expected_prefix text;
  allowed_mimes CONSTANT text[] := ARRAY[
    'image/jpeg',
    'image/png',
    'image/heic',
    'image/heif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/dicom',
    'application/dicom+json',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'audio/ogg',
    'audio/webm',
    'audio/aac',
    'audio/x-m4a'
  ];
BEGIN
  IF position('..' IN NEW.file_path) > 0 THEN
    RAISE EXCEPTION 'Invalid file path';
  END IF;

  expected_prefix := NEW.patient_id::text || '/';
  IF left(NEW.file_path, char_length(expected_prefix)) <> expected_prefix THEN
    RAISE EXCEPTION 'file_path must stay inside the patient folder';
  END IF;

  IF substr(NEW.file_path, char_length(expected_prefix) + 1) !~ '^[0-9a-fA-F-]{36}-[A-Za-z0-9._-]+$' THEN
    RAISE EXCEPTION 'file_path must use <patient_id>/<uuid>-<safe-filename>';
  END IF;

  IF NOT (
    NEW.mime_type = ANY(allowed_mimes)
    OR (NEW.mime_type = 'application/octet-stream' AND lower(NEW.file_path) LIKE '%.dcm')
  ) THEN
    RAISE EXCEPTION 'Unsupported file type: %', NEW.mime_type;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_medical_files_validate
  BEFORE INSERT OR UPDATE ON public.medical_files
  FOR EACH ROW EXECUTE FUNCTION public.medical_files_validate_row();

CREATE TRIGGER trg_medical_files_updated_at
  BEFORE UPDATE ON public.medical_files
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_family_history_updated_at
  BEFORE UPDATE ON public.family_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_vitals_updated_at
  BEFORE UPDATE ON public.vitals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. Row Level Security on medical_files, family_history, vitals
-- ============================================================================

ALTER TABLE public.medical_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vitals ENABLE ROW LEVEL SECURITY;

-- medical_files
CREATE POLICY medical_files_select_patient_or_guardian
  ON public.medical_files FOR SELECT
  TO authenticated
  USING (public.can_access_patient_records(patient_id));

CREATE POLICY medical_files_insert_patient_or_guardian
  ON public.medical_files FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.can_access_patient_records(patient_id)
  );

CREATE POLICY medical_files_update_patient_or_guardian
  ON public.medical_files FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY medical_files_delete_owner
  ON public.medical_files FOR DELETE
  TO authenticated
  USING (public.is_patient_owner(patient_id));

-- family_history
CREATE POLICY family_history_select_patient_or_guardian
  ON public.family_history FOR SELECT
  TO authenticated
  USING (public.can_access_patient_records(patient_id));

CREATE POLICY family_history_insert_patient_or_guardian
  ON public.family_history FOR INSERT
  TO authenticated
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY family_history_update_patient_or_guardian
  ON public.family_history FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY family_history_delete_patient_or_guardian
  ON public.family_history FOR DELETE
  TO authenticated
  USING (public.can_access_patient_records(patient_id));

-- vitals
CREATE POLICY vitals_select_patient_or_guardian
  ON public.vitals FOR SELECT
  TO authenticated
  USING (public.can_access_patient_records(patient_id));

CREATE POLICY vitals_insert_patient_or_guardian
  ON public.vitals FOR INSERT
  TO authenticated
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY vitals_update_patient_or_guardian
  ON public.vitals FOR UPDATE
  TO authenticated
  USING (public.can_access_patient_records(patient_id))
  WITH CHECK (public.can_access_patient_records(patient_id));

CREATE POLICY vitals_delete_patient_or_guardian
  ON public.vitals FOR DELETE
  TO authenticated
  USING (public.can_access_patient_records(patient_id));

-- ============================================================================
-- 7. Private Storage Bucket "medical-files" & Storage RLS
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'medical-files',
  'medical-files',
  false,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/heic',
    'image/heif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/dicom',
    'application/dicom+json',
    'application/octet-stream',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'audio/ogg',
    'audio/webm',
    'audio/aac',
    'audio/x-m4a'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 52428800,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY storage_medical_files_select
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-files'
    AND public.can_access_medical_file_path(name)
  );

CREATE POLICY storage_medical_files_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'medical-files'
    AND public.can_access_medical_file_path(name)
  );

CREATE POLICY storage_medical_files_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'medical-files'
    AND public.can_access_medical_file_path(name)
  )
  WITH CHECK (
    bucket_id = 'medical-files'
    AND public.can_access_medical_file_path(name)
  );

CREATE POLICY storage_medical_files_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'medical-files'
    AND public.can_access_medical_file_path(name)
  );
