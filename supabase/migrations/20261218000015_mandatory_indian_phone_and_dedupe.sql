-- ============================================================================
-- UniCase Phase 11 Migration 15: Mandatory Indian Mobile Number (+91XXXXXXXXXX)
-- & Duplicate Account / Adult / Dependent Prevention
-- Do NOT execute automatically; review and apply manually via Supabase SQL Editor / CLI.
-- ============================================================================

-- ============================================================================
-- 0. READ-ONLY PRE-FLIGHT REPORT QUERIES (Run these first before applying!)
--    No rows are deleted or silently discarded.
-- ============================================================================
-- (a) Profiles with NULL, empty, or non-Indian-mobile phone numbers:
--     SELECT id, role, full_name, phone, created_at
--     FROM public.profiles
--     WHERE phone IS NULL
--        OR trim(phone) = ''
--        OR regexp_replace(phone, '[\s\-().]', '', 'g') !~ '^(\+91|0091|91|0)?[6-9][0-9]{9}$'
--     ORDER BY created_at;
--
-- (b) Duplicate normalized phones in public.profiles:
--     SELECT
--       '+91' || right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) AS normalized_phone,
--       count(*) AS account_count,
--       array_agg(id ORDER BY created_at) AS profile_ids
--     FROM public.profiles
--     WHERE phone IS NOT NULL
--       AND regexp_replace(phone, '[\s\-().]', '', 'g') ~ '^(\+91|0091|91|0)?[6-9][0-9]{9}$'
--     GROUP BY 1
--     HAVING count(*) > 1;
--
-- (c) Adult patients missing phone or with invalid phone format:
--     SELECT id, owner_user_id, full_name, dob, phone, is_minor, created_at
--     FROM public.patients
--     WHERE is_minor = false
--       AND (
--         phone IS NULL
--         OR trim(phone) = ''
--         OR regexp_replace(phone, '[\s\-().]', '', 'g') !~ '^(\+91|0091|91|0)?[6-9][0-9]{9}$'
--       )
--     ORDER BY created_at;
--
-- (d) Duplicate adult patients (same lower(trim(full_name)), dob, normalized phone):
--     SELECT
--       lower(trim(full_name)) AS norm_name,
--       dob,
--       '+91' || right(regexp_replace(phone, '[^0-9]', '', 'g'), 10) AS normalized_phone,
--       count(*) AS patient_count,
--       array_agg(id ORDER BY created_at) AS patient_ids
--     FROM public.patients
--     WHERE is_minor = false
--       AND phone IS NOT NULL
--       AND regexp_replace(phone, '[\s\-().]', '', 'g') ~ '^(\+91|0091|91|0)?[6-9][0-9]{9}$'
--     GROUP BY 1, 2, 3
--     HAVING count(*) > 1;
--
-- (e) Duplicate dependents under the same guardian (name + dob + birth_time):
--     SELECT
--       COALESCE(guardian_user_id, owner_user_id) AS guardian_id,
--       lower(trim(full_name)) AS norm_name,
--       dob,
--       COALESCE(birth_time, '00:00:00'::time) AS norm_birth_time,
--       count(*) AS dependent_count,
--       array_agg(id ORDER BY created_at) AS patient_ids
--     FROM public.patients
--     WHERE is_minor = true
--     GROUP BY 1, 2, 3, 4
--     HAVING count(*) > 1;

-- ============================================================================
-- 1. Pure Indian Mobile Normalizer Helper (internal, locked down below)
--    Converts valid 10-digit Indian mobile numbers (6-9XXXXXXXXX), with or
--    without leading 0 / 91 / +91 and spaces/dashes, to '+91XXXXXXXXXX'.
--    Returns NULL if empty or invalid.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.normalize_indian_mobile(raw_phone text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  cleaned text;
  digits text;
BEGIN
  IF raw_phone IS NULL THEN
    RETURN NULL;
  END IF;

  cleaned := regexp_replace(trim(raw_phone), '[\s\-().]', '', 'g');
  IF cleaned = '' THEN
    RETURN NULL;
  END IF;

  IF cleaned LIKE '+91%' THEN
    digits := substr(cleaned, 4);
  ELSIF cleaned LIKE '0091%' THEN
    digits := substr(cleaned, 5);
  ELSIF cleaned ~ '^91[6-9][0-9]{9}$' THEN
    digits := substr(cleaned, 3);
  ELSIF cleaned ~ '^0[6-9][0-9]{9}$' THEN
    digits := substr(cleaned, 2);
  ELSE
    digits := cleaned;
  END IF;

  IF digits ~ '^[6-9][0-9]{9}$' THEN
    RETURN '+91' || digits;
  END IF;

  RETURN NULL;
END;
$$;

-- ============================================================================
-- 2. Safely Normalize Existing Valid Indian Mobile Numbers (No Row Deletion)
--    Only rewrites rows whose normalized value is valid AND does not collide
--    with another profile row. Leaves ambiguous/duplicate rows untouched and
--    reports them via RAISE NOTICE.
-- ============================================================================

DO $$
DECLARE
  bad_profile_phones int := 0;
  dup_profile_phones int := 0;
  bad_adult_phones int := 0;
  dup_adults int := 0;
  dup_dependents int := 0;
BEGIN
  -- Normalize unambiguous valid phones in profiles
  WITH candidates AS (
    SELECT
      id,
      public.normalize_indian_mobile(phone) AS norm_phone
    FROM public.profiles
    WHERE phone IS NOT NULL
      AND public.normalize_indian_mobile(phone) IS NOT NULL
      AND phone <> public.normalize_indian_mobile(phone)
  ),
  safe_targets AS (
    SELECT c.id, c.norm_phone
    FROM candidates c
    WHERE NOT EXISTS (
      SELECT 1 FROM public.profiles p2
      WHERE p2.id <> c.id
        AND public.normalize_indian_mobile(p2.phone) = c.norm_phone
    )
  )
  UPDATE public.profiles p
  SET phone = s.norm_phone
  FROM safe_targets s
  WHERE p.id = s.id;

  -- Normalize valid phones in patients (adults & any minors that already had one)
  UPDATE public.patients p
  SET phone = public.normalize_indian_mobile(p.phone)
  WHERE p.phone IS NOT NULL
    AND public.normalize_indian_mobile(p.phone) IS NOT NULL
    AND p.phone <> public.normalize_indian_mobile(p.phone);

  -- Report rows needing manual attention (never deleted)
  SELECT count(*) INTO bad_profile_phones
  FROM public.profiles
  WHERE phone IS NULL OR phone !~ '^\+91[6-9][0-9]{9}$';

  SELECT count(*) INTO dup_profile_phones
  FROM (
    SELECT public.normalize_indian_mobile(phone) AS np
    FROM public.profiles
    WHERE public.normalize_indian_mobile(phone) IS NOT NULL
    GROUP BY 1
    HAVING count(*) > 1
  ) d;

  SELECT count(*) INTO bad_adult_phones
  FROM public.patients
  WHERE is_minor = false
    AND (phone IS NULL OR phone !~ '^\+91[6-9][0-9]{9}$');

  SELECT count(*) INTO dup_adults
  FROM (
    SELECT lower(trim(full_name)), dob, phone
    FROM public.patients
    WHERE is_minor = false AND phone IS NOT NULL
    GROUP BY 1, 2, 3
    HAVING count(*) > 1
  ) da;

  SELECT count(*) INTO dup_dependents
  FROM (
    SELECT
      COALESCE(guardian_user_id, owner_user_id),
      lower(trim(full_name)),
      dob,
      COALESCE(birth_time, '00:00:00'::time)
    FROM public.patients
    WHERE is_minor = true
    GROUP BY 1, 2, 3, 4
    HAVING count(*) > 1
  ) dd;

  IF bad_profile_phones > 0 THEN
    RAISE NOTICE 'Pre-flight: % profile(s) have NULL or non-E.164 phone numbers. New writes are enforced via NOT VALID check constraint.', bad_profile_phones;
  END IF;
  IF dup_profile_phones > 0 THEN
    RAISE WARNING 'Pre-flight: % duplicate normalized phone group(s) found in public.profiles. Resolve them manually before creating idx_profiles_phone_unique.', dup_profile_phones;
  END IF;
  IF bad_adult_phones > 0 THEN
    RAISE NOTICE 'Pre-flight: % adult patient(s) have NULL or non-E.164 phone numbers. New writes are enforced via NOT VALID check constraint.', bad_adult_phones;
  END IF;
  IF dup_adults > 0 THEN
    RAISE WARNING 'Pre-flight: % duplicate adult patient group(s) found in public.patients. Resolve them manually before creating idx_patients_adult_unique.', dup_adults;
  END IF;
  IF dup_dependents > 0 THEN
    RAISE WARNING 'Pre-flight: % duplicate dependent group(s) found in public.patients. Resolve them manually before creating idx_patients_dependent_unique.', dup_dependents;
  END IF;
END;
$$;

-- ============================================================================
-- 3. CHECK Constraints (NOT VALID so legacy rows are not deleted or broken;
--    every new INSERT and UPDATE is strictly validated)
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_profiles_phone_format'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT chk_profiles_phone_format
      CHECK (
        (phone IS NULL AND role NOT IN ('patient', 'guardian'))
        OR (phone IS NOT NULL AND phone ~ '^\+91[6-9][0-9]{9}$')
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chk_patients_adult_phone_format'
      AND conrelid = 'public.patients'::regclass
  ) THEN
    ALTER TABLE public.patients
      ADD CONSTRAINT chk_patients_adult_phone_format
      CHECK (
        (is_minor = true AND (phone IS NULL OR phone ~ '^\+91[6-9][0-9]{9}$'))
        OR (is_minor = false AND phone IS NOT NULL AND phone ~ '^\+91[6-9][0-9]{9}$')
      ) NOT VALID;
  END IF;
END;
$$;

-- Validate constraints automatically only when no legacy rows violate them
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE (phone IS NULL AND role IN ('patient', 'guardian'))
       OR (phone IS NOT NULL AND phone !~ '^\+91[6-9][0-9]{9}$')
  ) THEN
    ALTER TABLE public.profiles VALIDATE CONSTRAINT chk_profiles_phone_format;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.patients
    WHERE (is_minor = false AND (phone IS NULL OR phone !~ '^\+91[6-9][0-9]{9}$'))
       OR (is_minor = true AND phone IS NOT NULL AND phone !~ '^\+91[6-9][0-9]{9}$')
  ) THEN
    ALTER TABLE public.patients VALIDATE CONSTRAINT chk_patients_adult_phone_format;
  END IF;
END;
$$;

-- ============================================================================
-- 4. UNIQUE Indexes
--    - One account per phone on profiles (ignores NULL for non-patient system rows)
--    - No duplicate adult patient (lower(trim(full_name)), dob, phone WHERE is_minor = false)
--    - No duplicate dependent under the same guardian (name + dob + birth_time WHERE is_minor = true)
--    Skipped with a clear WARNING if legacy duplicates already exist (no silent deletion).
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE phone IS NOT NULL
    GROUP BY phone
    HAVING count(*) > 1
  ) THEN
    RAISE WARNING 'Skipped idx_profiles_phone_unique because duplicate phones exist in public.profiles. Clean them up and re-run CREATE UNIQUE INDEX idx_profiles_phone_unique.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_phone_unique
      ON public.profiles (phone)
      WHERE phone IS NOT NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.patients
    WHERE is_minor = false
      AND phone IS NOT NULL
    GROUP BY lower(trim(full_name)), dob, phone
    HAVING count(*) > 1
  ) THEN
    RAISE WARNING 'Skipped idx_patients_adult_unique because duplicate adult patients exist in public.patients. Clean them up and re-run CREATE UNIQUE INDEX idx_patients_adult_unique.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_adult_unique
      ON public.patients (lower(trim(full_name)), dob, phone)
      WHERE is_minor = false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.patients
    WHERE is_minor = true
    GROUP BY COALESCE(guardian_user_id, owner_user_id), lower(trim(full_name)), dob, COALESCE(birth_time, '00:00:00'::time)
    HAVING count(*) > 1
  ) THEN
    RAISE WARNING 'Skipped idx_patients_dependent_unique because duplicate dependents exist in public.patients. Clean them up and re-run CREATE UNIQUE INDEX idx_patients_dependent_unique.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_dependent_unique
      ON public.patients (
        COALESCE(guardian_user_id, owner_user_id),
        lower(trim(full_name)),
        dob,
        COALESCE(birth_time, '00:00:00'::time)
      )
      WHERE is_minor = true;
  END IF;
END;
$$;

-- ============================================================================
-- 5. Update handle_new_user() Trigger Function
--    Enforces mandatory Indian mobile (+91XXXXXXXXXX) for patient & guardian
--    sign-ups and turns SQLSTATE 23505 on profiles.phone into a clear message.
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
  raw_phone text;
  normalized_phone text;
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

  raw_phone := NEW.raw_user_meta_data->>'phone';
  normalized_phone := public.normalize_indian_mobile(raw_phone);

  IF normalized_phone IS NULL THEN
    RAISE EXCEPTION 'Please enter a 10-digit mobile number.'
      USING ERRCODE = '23514',
            CONSTRAINT = 'chk_profiles_phone_format';
  END IF;

  BEGIN
    INSERT INTO public.profiles (id, role, full_name, phone, language)
    VALUES (
      NEW.id,
      safe_role,
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      normalized_phone,
      chosen_lang
    );
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'This phone number is already used by another account.'
        USING ERRCODE = '23505',
              CONSTRAINT = 'idx_profiles_phone_unique';
  END;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- 6. Update create_patient_health_card() RPC
--    - Adds input_phone (mandatory for adults, optional/ignored for minors)
--      and input_birth_time (optional, used in dependent deduplication)
--    - Normalizes Indian mobile to +91XXXXXXXXXX
--    - Maps SQLSTATE 23505 & 23514 into kind, human-friendly messages while
--      preserving ERRCODE 23505 / 23514 and keeping generate_universal_id() server-only
-- ============================================================================

DROP FUNCTION IF EXISTS public.create_patient_health_card(
  text, date, text, text, numeric, numeric, text, uuid, uuid, boolean, text
);

CREATE OR REPLACE FUNCTION public.create_patient_health_card(
  input_full_name text,
  input_dob date,
  input_gender text DEFAULT NULL,
  input_blood_group text DEFAULT NULL,
  input_height_cm numeric DEFAULT NULL,
  input_weight_kg numeric DEFAULT NULL,
  input_address text DEFAULT NULL,
  input_primary_hospital_id uuid DEFAULT NULL,
  input_primary_doctor_id uuid DEFAULT NULL,
  input_is_minor boolean DEFAULT false,
  input_account_role text DEFAULT 'patient',
  input_phone text DEFAULT NULL,
  input_birth_time time DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions, pg_temp
AS $$
DECLARE
  caller_uid uuid := auth.uid();
  clean_name text := trim(COALESCE(input_full_name, ''));
  clean_gender text := NULLIF(trim(COALESCE(input_gender, '')), '');
  clean_blood text := NULLIF(trim(COALESCE(input_blood_group, '')), '');
  clean_address text := NULLIF(trim(COALESCE(input_address, '')), '');
  is_minor_card boolean := COALESCE(input_is_minor, false);
  prof_rec public.profiles%ROWTYPE;
  auth_meta jsonb;
  effective_role public.user_role := 'patient';
  normalized_input_phone text := public.normalize_indian_mobile(input_phone);
  normalized_profile_phone text := NULL;
  patient_phone text := NULL;
  resolved_hospital_id uuid := NULL;
  resolved_doctor_id uuid := NULL;
  created_patient public.patients%ROWTYPE;
  err_constraint text;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(clean_name) = 0 THEN
    RAISE EXCEPTION 'Please enter the full name.';
  END IF;

  IF input_dob IS NULL OR input_dob > CURRENT_DATE THEN
    RAISE EXCEPTION 'Please enter a valid date of birth.';
  END IF;

  IF input_height_cm IS NOT NULL AND (input_height_cm < 30 OR input_height_cm > 250) THEN
    RAISE EXCEPTION 'Height must be between 30 and 250 cm';
  END IF;

  IF input_weight_kg IS NOT NULL AND (input_weight_kg < 1 OR input_weight_kg > 300) THEN
    RAISE EXCEPTION 'Weight must be between 1 and 300 kg';
  END IF;

  -- Validate & normalize phone for adult patients
  IF NOT is_minor_card THEN
    IF NULLIF(trim(COALESCE(input_phone, '')), '') IS NOT NULL THEN
      IF normalized_input_phone IS NULL THEN
        RAISE EXCEPTION 'Please enter a 10-digit mobile number.'
          USING ERRCODE = '23514',
                CONSTRAINT = 'chk_patients_adult_phone_format';
      END IF;
      patient_phone := normalized_input_phone;
    ELSE
      SELECT public.normalize_indian_mobile(p.phone)
      INTO normalized_profile_phone
      FROM public.profiles p
      WHERE p.id = caller_uid;

      patient_phone := normalized_profile_phone;
    END IF;

    IF patient_phone IS NULL THEN
      RAISE EXCEPTION 'Please enter a 10-digit mobile number.'
        USING ERRCODE = '23514',
              CONSTRAINT = 'chk_patients_adult_phone_format';
    END IF;
  ELSE
    -- Babies and dependents do not require their own phone number
    patient_phone := NULL;
  END IF;

  -- Self-heal missing profile row if auth user existed before trigger setup
  SELECT * INTO prof_rec FROM public.profiles WHERE id = caller_uid;
  IF NOT FOUND THEN
    SELECT u.raw_user_meta_data INTO auth_meta
    FROM auth.users u
    WHERE u.id = caller_uid;

    normalized_profile_phone := COALESCE(
      public.normalize_indian_mobile(auth_meta->>'phone'),
      patient_phone
    );

    IF normalized_profile_phone IS NULL THEN
      RAISE EXCEPTION 'Please enter a 10-digit mobile number.'
        USING ERRCODE = '23514',
              CONSTRAINT = 'chk_profiles_phone_format';
    END IF;

    BEGIN
      INSERT INTO public.profiles (id, role, full_name, phone, language)
      VALUES (
        caller_uid,
        CASE
          WHEN COALESCE(input_account_role, auth_meta->>'role', 'patient') = 'guardian'
            THEN 'guardian'::public.user_role
          ELSE 'patient'::public.user_role
        END,
        COALESCE(NULLIF(trim(COALESCE(auth_meta->>'full_name', '')), ''), clean_name),
        normalized_profile_phone,
        CASE
          WHEN auth_meta->>'language' = 'ta' THEN 'ta'
          ELSE 'en'
        END
      )
      ON CONFLICT (id) DO NOTHING;
    EXCEPTION
      WHEN unique_violation THEN
        RAISE EXCEPTION 'This phone number is already used by another account.'
          USING ERRCODE = '23505',
                CONSTRAINT = 'idx_profiles_phone_unique';
    END;

    SELECT * INTO prof_rec FROM public.profiles WHERE id = caller_uid;
  ELSIF prof_rec.phone IS NULL AND patient_phone IS NOT NULL AND prof_rec.role IN ('patient', 'guardian') THEN
    -- Backfill legacy NULL profile phone cleanly when registering an adult
    BEGIN
      UPDATE public.profiles
      SET phone = patient_phone
      WHERE id = caller_uid
        AND phone IS NULL;
    EXCEPTION
      WHEN unique_violation THEN
        RAISE EXCEPTION 'This phone number is already used by another account.'
          USING ERRCODE = '23505',
                CONSTRAINT = 'idx_profiles_phone_unique';
    END;
  END IF;

  effective_role := COALESCE(prof_rec.role, 'patient'::public.user_role);

  IF input_primary_hospital_id IS NOT NULL THEN
    SELECT h.id INTO resolved_hospital_id
    FROM public.hospitals h
    WHERE h.id = input_primary_hospital_id
      AND h.is_active = true
    LIMIT 1;
  END IF;

  IF input_primary_doctor_id IS NOT NULL THEN
    SELECT d.id INTO resolved_doctor_id
    FROM public.doctors d
    WHERE d.id = input_primary_doctor_id
      AND d.status = 'verified'
    LIMIT 1;
  END IF;

  BEGIN
    INSERT INTO public.patients (
      owner_user_id,
      guardian_user_id,
      full_name,
      dob,
      birth_time,
      gender,
      blood_group,
      height_cm,
      weight_kg,
      address,
      phone,
      primary_hospital_id,
      primary_doctor_id,
      is_minor
    )
    VALUES (
      caller_uid,
      CASE WHEN effective_role = 'guardian' THEN caller_uid ELSE NULL END,
      clean_name,
      input_dob,
      CASE WHEN is_minor_card THEN input_birth_time ELSE NULL END,
      clean_gender,
      clean_blood,
      input_height_cm,
      input_weight_kg,
      clean_address,
      patient_phone,
      resolved_hospital_id,
      resolved_doctor_id,
      is_minor_card
    )
    RETURNING * INTO created_patient;
  EXCEPTION
    WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS err_constraint = CONSTRAINT_NAME;
      IF err_constraint = 'idx_patients_dependent_unique' OR is_minor_card THEN
        RAISE EXCEPTION 'A dependent Health Card with this name and birth date already exists under your account.'
          USING ERRCODE = '23505',
                CONSTRAINT = 'idx_patients_dependent_unique';
      ELSE
        RAISE EXCEPTION 'An adult Health Card with this name, date of birth, and phone number already exists.'
          USING ERRCODE = '23505',
                CONSTRAINT = 'idx_patients_adult_unique';
      END IF;
    WHEN check_violation THEN
      RAISE EXCEPTION 'Please enter a 10-digit mobile number.'
        USING ERRCODE = '23514',
              CONSTRAINT = 'chk_patients_adult_phone_format';
  END;

  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    caller_uid,
    created_patient.id,
    'patient_card_created',
    jsonb_build_object(
      'is_minor', is_minor_card,
      'primary_hospital_id', resolved_hospital_id,
      'primary_doctor_id', resolved_doctor_id
    )
  );

  RETURN jsonb_build_object(
    'id', created_patient.id,
    'universal_id', created_patient.universal_id
  );
END;
$$;

-- ============================================================================
-- 7. Privileges & Server-Only Safeguards (consistent with Migration 12)
-- ============================================================================

REVOKE ALL ON FUNCTION public.normalize_indian_mobile(text) FROM PUBLIC, anon, authenticated;
GRANT ALL ON FUNCTION public.normalize_indian_mobile(text) TO service_role;

REVOKE ALL ON FUNCTION public.generate_universal_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.patients_set_universal_id() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.create_patient_health_card(
  text, date, text, text, numeric, numeric, text, uuid, uuid, boolean, text, text, time
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_patient_health_card(
  text, date, text, text, numeric, numeric, text, uuid, uuid, boolean, text, text, time
) TO authenticated;
