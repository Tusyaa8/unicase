-- ============================================================================
-- UniCase Phase 11 Migration 14: Reliable Health Card Creation RPC,
-- Missing Profile Self-Heal & Patients Table Grant Safeguard
-- Do NOT execute automatically; apply manually via Supabase CLI / SQL editor.
-- ============================================================================

-- 1. Backfill any auth.users accounts that do not yet have a public.profiles row
INSERT INTO public.profiles (id, role, full_name, phone, language)
SELECT
  u.id,
  CASE
    WHEN COALESCE(u.raw_user_meta_data->>'role', 'patient') = 'guardian'
      THEN 'guardian'::public.user_role
    ELSE 'patient'::public.user_role
  END,
  COALESCE(u.raw_user_meta_data->>'full_name', ''),
  u.raw_user_meta_data->>'phone',
  CASE
    WHEN u.raw_user_meta_data->>'language' = 'ta' THEN 'ta'
    ELSE 'en'
  END
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 2. Ensure core Health Card table grants are present for authenticated users
GRANT SELECT, INSERT, UPDATE ON TABLE public.patients TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT ON TABLE public.audit_logs TO authenticated;
GRANT SELECT ON TABLE public.hospitals TO authenticated;
GRANT SELECT ON TABLE public.verified_doctors_view TO authenticated;

-- 3. SECURITY DEFINER RPC for Health Card creation
--    Self-heals missing profile rows if an older auth account had no profile,
--    validates fields and optional hospital/doctor links, generates universal_id
--    via the BEFORE INSERT trigger, and writes the audit log atomically.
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
  input_account_role text DEFAULT 'patient'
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
  prof_rec public.profiles%ROWTYPE;
  auth_meta jsonb;
  effective_role public.user_role := 'patient';
  resolved_hospital_id uuid := NULL;
  resolved_doctor_id uuid := NULL;
  created_patient public.patients%ROWTYPE;
BEGIN
  IF caller_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(clean_name) = 0 THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF input_dob IS NULL OR input_dob > CURRENT_DATE THEN
    RAISE EXCEPTION 'A valid date of birth is required';
  END IF;

  IF input_height_cm IS NOT NULL AND (input_height_cm < 30 OR input_height_cm > 250) THEN
    RAISE EXCEPTION 'Height must be between 30 and 250 cm';
  END IF;

  IF input_weight_kg IS NOT NULL AND (input_weight_kg < 1 OR input_weight_kg > 300) THEN
    RAISE EXCEPTION 'Weight must be between 1 and 300 kg';
  END IF;

  -- Self-heal missing profile row if auth user existed before trigger setup
  SELECT * INTO prof_rec FROM public.profiles WHERE id = caller_uid;
  IF NOT FOUND THEN
    SELECT u.raw_user_meta_data INTO auth_meta
    FROM auth.users u
    WHERE u.id = caller_uid;

    INSERT INTO public.profiles (id, role, full_name, phone, language)
    VALUES (
      caller_uid,
      CASE
        WHEN COALESCE(input_account_role, auth_meta->>'role', 'patient') = 'guardian'
          THEN 'guardian'::public.user_role
        ELSE 'patient'::public.user_role
      END,
      COALESCE(NULLIF(trim(COALESCE(auth_meta->>'full_name', '')), ''), clean_name),
      auth_meta->>'phone',
      CASE
        WHEN auth_meta->>'language' = 'ta' THEN 'ta'
        ELSE 'en'
      END
    )
    ON CONFLICT (id) DO NOTHING;

    SELECT * INTO prof_rec FROM public.profiles WHERE id = caller_uid;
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

  INSERT INTO public.patients (
    owner_user_id,
    guardian_user_id,
    full_name,
    dob,
    gender,
    blood_group,
    height_cm,
    weight_kg,
    address,
    primary_hospital_id,
    primary_doctor_id,
    is_minor
  )
  VALUES (
    caller_uid,
    CASE WHEN effective_role = 'guardian' THEN caller_uid ELSE NULL END,
    clean_name,
    input_dob,
    clean_gender,
    clean_blood,
    input_height_cm,
    input_weight_kg,
    clean_address,
    resolved_hospital_id,
    resolved_doctor_id,
    COALESCE(input_is_minor, false)
  )
  RETURNING * INTO created_patient;

  INSERT INTO public.audit_logs (user_id, patient_id, action, details)
  VALUES (
    caller_uid,
    created_patient.id,
    'patient_card_created',
    jsonb_build_object(
      'is_minor', COALESCE(input_is_minor, false),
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

REVOKE ALL ON FUNCTION public.create_patient_health_card(
  text, date, text, text, numeric, numeric, text, uuid, uuid, boolean, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_patient_health_card(
  text, date, text, text, numeric, numeric, text, uuid, uuid, boolean, text
) TO authenticated;
