-- ============================================================================
-- UniCase Phase 9 Migration: Coimbatore Hospitals, Demo Doctors & Directory API
-- Do NOT execute automatically; run manually via Supabase CLI / SQL editor.
-- ============================================================================

-- 1. Add is_active and area columns to public.hospitals
ALTER TABLE public.hospitals
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS area text;

CREATE INDEX IF NOT EXISTS idx_hospitals_is_active_city
  ON public.hospitals(is_active, city);

-- 2. Deactivate the 5 old generic demo hospitals (keep their rows intact)
UPDATE public.hospitals
SET is_active = false
WHERE registration_no IN (
  'DEMO-HOSP-01',
  'DEMO-HOSP-02',
  'DEMO-HOSP-03',
  'DEMO-HOSP-04',
  'DEMO-HOSP-05'
);

-- 3. Upsert the 12 Coimbatore demo hospitals (NO street addresses, NO phone numbers)
WITH coimbatore_hospitals (name, area, city, state, registration_no) AS (
  VALUES
    ('PSG Hospitals', 'Peelamedu', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-01'),
    ('Kovai Medical Center and Hospital (KMCH)', 'Kalapatti / Avinashi Road', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-02'),
    ('Coimbatore Medical College Hospital', 'Gopalapuram', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-03'),
    ('G. Kuppuswamy Naidu Memorial Hospital', 'Pappanaickenpalayam', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-04'),
    ('Ganga Hospital', 'Saibaba Colony', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-05'),
    ('Sri Ramakrishna Hospital', 'Siddhapudur', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-06'),
    ('Royal Care Super Speciality Hospital', 'Neelambur', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-07'),
    ('ESI Hospital Coimbatore', 'Singanallur', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-08'),
    ('Kongunadu Hospital', 'Tatabad', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-09'),
    ('Green Valley Clinic (Demo)', 'R.S. Puram', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-10'),
    ('Race Course Family Clinic (Demo)', 'Race Course', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-11'),
    ('Gandhipuram Community Hospital (Demo)', 'Gandhipuram', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-12')
),
upserted_hospitals AS (
  INSERT INTO public.hospitals (name, area, city, state, address, phone, registration_no, is_demo, is_active)
  SELECT ch.name, ch.area, ch.city, ch.state, NULL, NULL, ch.registration_no, true, true
  FROM coimbatore_hospitals ch
  ON CONFLICT (registration_no) DO UPDATE SET
    name = EXCLUDED.name,
    area = EXCLUDED.area,
    city = EXCLUDED.city,
    state = EXCLUDED.state,
    address = NULL,
    phone = NULL,
    is_demo = true,
    is_active = true
  RETURNING id, registration_no
),
doctor_seed (display_name, registration_no, council, specialty, hospital_reg) AS (
  VALUES
    ('Dr. Demo Lakshmi (Demo)', 'DEMO-0016', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-01'),
    ('Dr. Demo Aravind (Demo)', 'DEMO-0017', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-01'),
    ('Dr. Demo Meera (Demo)', 'DEMO-0018', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-01'),

    ('Dr. Demo Karthikeyan (Demo)', 'DEMO-0019', 'Demo Medical Council', 'Neurology', 'DEMO-CBE-02'),
    ('Dr. Demo Nandini (Demo)', 'DEMO-0020', 'Demo Medical Council', 'Gynecology', 'DEMO-CBE-02'),
    ('Dr. Demo Vignesh (Demo)', 'DEMO-0021', 'Demo Medical Council', 'Orthopedics', 'DEMO-CBE-02'),

    ('Dr. Demo Selvam (Demo)', 'DEMO-0022', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-03'),
    ('Dr. Demo Kalpana (Demo)', 'DEMO-0023', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-03'),
    ('Dr. Demo Praveen (Demo)', 'DEMO-0024', 'Demo Medical Council', 'ENT', 'DEMO-CBE-03'),

    ('Dr. Demo Deepika (Demo)', 'DEMO-0025', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-04'),
    ('Dr. Demo Harish (Demo)', 'DEMO-0026', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-04'),
    ('Dr. Demo Sowmya (Demo)', 'DEMO-0027', 'Demo Medical Council', 'Dermatology', 'DEMO-CBE-04'),

    ('Dr. Demo Raghavan (Demo)', 'DEMO-0028', 'Demo Medical Council', 'Orthopedics', 'DEMO-CBE-05'),
    ('Dr. Demo Pavithra (Demo)', 'DEMO-0029', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-05'),
    ('Dr. Demo Naveen (Demo)', 'DEMO-0030', 'Demo Medical Council', 'Neurology', 'DEMO-CBE-05'),

    ('Dr. Demo Vasuki (Demo)', 'DEMO-0031', 'Demo Medical Council', 'Diabetology', 'DEMO-CBE-06'),
    ('Dr. Demo Bharath (Demo)', 'DEMO-0032', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-06'),
    ('Dr. Demo Janani (Demo)', 'DEMO-0033', 'Demo Medical Council', 'Gynecology', 'DEMO-CBE-06'),

    ('Dr. Demo Senthil (Demo)', 'DEMO-0034', 'Demo Medical Council', 'Neurology', 'DEMO-CBE-07'),
    ('Dr. Demo Gayathri (Demo)', 'DEMO-0035', 'Demo Medical Council', 'Dermatology', 'DEMO-CBE-07'),
    ('Dr. Demo Dinesh (Demo)', 'DEMO-0036', 'Demo Medical Council', 'ENT', 'DEMO-CBE-07'),

    ('Dr. Demo Muthu (Demo)', 'DEMO-0037', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-08'),
    ('Dr. Demo Rohini (Demo)', 'DEMO-0038', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-08'),
    ('Dr. Demo Ashok (Demo)', 'DEMO-0039', 'Demo Medical Council', 'Orthopedics', 'DEMO-CBE-08'),

    ('Dr. Demo Suganya (Demo)', 'DEMO-0040', 'Demo Medical Council', 'Gynecology', 'DEMO-CBE-09'),
    ('Dr. Demo Balaji (Demo)', 'DEMO-0041', 'Demo Medical Council', 'Diabetology', 'DEMO-CBE-09'),
    ('Dr. Demo Keerthana (Demo)', 'DEMO-0042', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-09'),

    ('Dr. Demo Saravanan (Demo)', 'DEMO-0043', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-10'),
    ('Dr. Demo Shanthi (Demo)', 'DEMO-0044', 'Demo Medical Council', 'Dermatology', 'DEMO-CBE-10'),
    ('Dr. Demo Manoj (Demo)', 'DEMO-0045', 'Demo Medical Council', 'ENT', 'DEMO-CBE-10'),

    ('Dr. Demo Subha (Demo)', 'DEMO-0046', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-11'),
    ('Dr. Demo Prakash (Demo)', 'DEMO-0047', 'Demo Medical Council', 'Diabetology', 'DEMO-CBE-11'),
    ('Dr. Demo Ramya (Demo)', 'DEMO-0048', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-11'),

    ('Dr. Demo Venkatesh (Demo)', 'DEMO-0049', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-12'),
    ('Dr. Demo Malini (Demo)', 'DEMO-0050', 'Demo Medical Council', 'Gynecology', 'DEMO-CBE-12'),
    ('Dr. Demo Gokul (Demo)', 'DEMO-0051', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-12')
),
upserted_doctors AS (
  INSERT INTO public.doctors (
    user_id,
    display_name,
    registration_no,
    council,
    specialty,
    hospital_id,
    status,
    verified_at,
    is_demo
  )
  SELECT
    NULL,
    ds.display_name,
    ds.registration_no,
    ds.council,
    ds.specialty,
    uh.id,
    'verified'::public.doctor_status,
    now(),
    true
  FROM doctor_seed ds
  JOIN upserted_hospitals uh ON uh.registration_no = ds.hospital_reg
  ON CONFLICT (registration_no) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    council = EXCLUDED.council,
    specialty = EXCLUDED.specialty,
    hospital_id = EXCLUDED.hospital_id,
    status = 'verified'::public.doctor_status,
    verified_at = COALESCE(public.doctors.verified_at, now()),
    is_demo = true
  RETURNING id, registration_no, hospital_id
)
INSERT INTO public.doctor_hospitals (doctor_id, hospital_id)
SELECT ud.id, ud.hospital_id
FROM upserted_doctors ud
WHERE ud.hospital_id IS NOT NULL
ON CONFLICT (doctor_id, hospital_id) DO NOTHING;

-- 4. Update verified_doctors_view to hide doctors belonging to inactive hospitals
--    (Appends hospital_area at the end so existing column positions remain unchanged.)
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
  h.state AS hospital_state,
  d.user_id AS doctor_user_id,
  h.area AS hospital_area
FROM public.doctors d
LEFT JOIN public.doctor_hospitals dh ON dh.doctor_id = d.id
LEFT JOIN public.hospitals h ON h.id = dh.hospital_id
WHERE d.status = 'verified'
  AND (
    (h.id IS NOT NULL AND h.is_active = true)
    OR (
      d.is_demo = false
      AND h.id IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.doctor_hospitals dh2
        JOIN public.hospitals h2 ON h2.id = dh2.hospital_id
        WHERE dh2.doctor_id = d.id
          AND h2.is_active = false
      )
    )
  );

REVOKE ALL ON public.verified_doctors_view FROM PUBLIC, anon;
GRANT SELECT ON public.verified_doctors_view TO authenticated;

-- 5. Directory Search RPC supporting city and q filters (returns ONLY active hospitals & verified doctors)
CREATE OR REPLACE FUNCTION public.directory_search(
  city_filter text DEFAULT NULL,
  q_filter text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  clean_city text := NULLIF(trim(COALESCE(city_filter, '')), '');
  clean_q text := NULLIF(trim(COALESCE(q_filter, '')), '');
  hospitals_json jsonb;
  doctors_json jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', h.id,
        'name', h.name,
        'area', h.area,
        'city', h.city,
        'state', h.state,
        'registration_no', h.registration_no,
        'is_demo', h.is_demo,
        'is_active', h.is_active
      )
      ORDER BY h.name
    ),
    '[]'::jsonb
  )
  INTO hospitals_json
  FROM public.hospitals h
  WHERE h.is_active = true
    AND (clean_city IS NULL OR lower(h.city) = lower(clean_city))
    AND (
      clean_q IS NULL
      OR h.name ILIKE '%' || clean_q || '%'
      OR COALESCE(h.area, '') ILIKE '%' || clean_q || '%'
      OR h.city ILIKE '%' || clean_q || '%'
      OR EXISTS (
        SELECT 1
        FROM public.verified_doctors_view vd
        WHERE vd.hospital_id = h.id
          AND (
            vd.display_name ILIKE '%' || clean_q || '%'
            OR vd.specialty ILIKE '%' || clean_q || '%'
          )
      )
    );

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'doctor_id', vd.doctor_id,
        'display_name', vd.display_name,
        'specialty', vd.specialty,
        'is_demo', vd.is_demo,
        'hospital_id', vd.hospital_id,
        'hospital_name', vd.hospital_name,
        'hospital_area', vd.hospital_area,
        'hospital_city', vd.hospital_city,
        'hospital_state', vd.hospital_state,
        'doctor_user_id', vd.doctor_user_id
      )
      ORDER BY vd.display_name
    ),
    '[]'::jsonb
  )
  INTO doctors_json
  FROM public.verified_doctors_view vd
  WHERE (clean_city IS NULL OR lower(COALESCE(vd.hospital_city, '')) = lower(clean_city))
    AND (
      clean_q IS NULL
      OR vd.display_name ILIKE '%' || clean_q || '%'
      OR vd.specialty ILIKE '%' || clean_q || '%'
      OR COALESCE(vd.hospital_name, '') ILIKE '%' || clean_q || '%'
      OR COALESCE(vd.hospital_area, '') ILIKE '%' || clean_q || '%'
      OR COALESCE(vd.hospital_city, '') ILIKE '%' || clean_q || '%'
    );

  RETURN jsonb_build_object(
    'hospitals', hospitals_json,
    'doctors', doctors_json
  );
END;
$$;

REVOKE ALL ON FUNCTION public.directory_search(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.directory_search(text, text) TO authenticated;
