-- ============================================================================
-- UniCase Phase 9 Migration 10: Hospitals & Doctors In and Around Coimbatore
-- Do NOT execute automatically; run manually via Supabase CLI / SQL editor.
-- ============================================================================

-- 1. Upsert additional hospitals in and around Coimbatore (NO street addresses, NO phone numbers)
WITH around_coimbatore_hospitals (name, area, city, state, registration_no) AS (
  VALUES
    ('KMCH Sulur Hospital (Demo)', 'Sulur', 'Sulur', 'Tamil Nadu', 'DEMO-CBE-13'),
    ('Pollachi Government Hospital', 'Pollachi Town', 'Pollachi', 'Tamil Nadu', 'DEMO-CBE-14'),
    ('Nallamuthu Care Clinic (Demo)', 'Mahalingapuram', 'Pollachi', 'Tamil Nadu', 'DEMO-CBE-15'),
    ('Mettupalayam Government Hospital', 'Mettupalayam', 'Mettupalayam', 'Tamil Nadu', 'DEMO-CBE-16'),
    ('Nilgiri Foothills Clinic (Demo)', 'Ooty Main Road', 'Mettupalayam', 'Tamil Nadu', 'DEMO-CBE-17'),
    ('Tiruppur Medical College Hospital', 'Tiruppur', 'Tiruppur', 'Tamil Nadu', 'DEMO-CBE-18'),
    ('Revathi Medical Center', 'Avinashi Road', 'Tiruppur', 'Tamil Nadu', 'DEMO-CBE-19'),
    ('Avinashi Highway Clinic (Demo)', 'Avinashi', 'Avinashi', 'Tamil Nadu', 'DEMO-CBE-20'),
    ('Aravind Eye Hospital Coimbatore', 'Avinashi Road, Peelamedu', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-21'),
    ('Sankara Eye Hospital Coimbatore', 'Sathy Road, Saravanampatti', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-22')
),
upserted_hospitals AS (
  INSERT INTO public.hospitals (name, area, city, state, address, phone, registration_no, is_demo, is_active)
  SELECT ach.name, ach.area, ach.city, ach.state, NULL, NULL, ach.registration_no, true, true
  FROM around_coimbatore_hospitals ach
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
    ('Dr. Demo Elango (Demo)', 'DEMO-0052', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-13'),
    ('Dr. Demo Priya (Demo)', 'DEMO-0053', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-13'),
    ('Dr. Demo Sridhar (Demo)', 'DEMO-0054', 'Demo Medical Council', 'Orthopedics', 'DEMO-CBE-13'),

    ('Dr. Demo Kanmani (Demo)', 'DEMO-0055', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-14'),
    ('Dr. Demo Saravana (Demo)', 'DEMO-0056', 'Demo Medical Council', 'Gynecology', 'DEMO-CBE-14'),
    ('Dr. Demo Thirumalai (Demo)', 'DEMO-0057', 'Demo Medical Council', 'ENT', 'DEMO-CBE-14'),

    ('Dr. Demo Geetha (Demo)', 'DEMO-0058', 'Demo Medical Council', 'Diabetology', 'DEMO-CBE-15'),
    ('Dr. Demo Murugan (Demo)', 'DEMO-0059', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-15'),
    ('Dr. Demo Anitha (Demo)', 'DEMO-0060', 'Demo Medical Council', 'Dermatology', 'DEMO-CBE-15'),

    ('Dr. Demo Natarajan (Demo)', 'DEMO-0061', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-16'),
    ('Dr. Demo Revathi (Demo)', 'DEMO-0062', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-16'),
    ('Dr. Demo Kavin (Demo)', 'DEMO-0063', 'Demo Medical Council', 'Orthopedics', 'DEMO-CBE-16'),

    ('Dr. Demo Shalini (Demo)', 'DEMO-0064', 'Demo Medical Council', 'ENT', 'DEMO-CBE-17'),
    ('Dr. Demo Mohan (Demo)', 'DEMO-0065', 'Demo Medical Council', 'Dermatology', 'DEMO-CBE-17'),
    ('Dr. Demo Vidya (Demo)', 'DEMO-0066', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-17'),

    ('Dr. Demo Kumaran (Demo)', 'DEMO-0067', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-18'),
    ('Dr. Demo Mythili (Demo)', 'DEMO-0068', 'Demo Medical Council', 'Gynecology', 'DEMO-CBE-18'),
    ('Dr. Demo Prabhu (Demo)', 'DEMO-0069', 'Demo Medical Council', 'Neurology', 'DEMO-CBE-18'),

    ('Dr. Demo Swathi (Demo)', 'DEMO-0070', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-19'),
    ('Dr. Demo Deepak (Demo)', 'DEMO-0071', 'Demo Medical Council', 'Orthopedics', 'DEMO-CBE-19'),
    ('Dr. Demo Bhavani (Demo)', 'DEMO-0072', 'Demo Medical Council', 'Diabetology', 'DEMO-CBE-19'),

    ('Dr. Demo Vivek (Demo)', 'DEMO-0073', 'Demo Medical Council', 'General Medicine', 'DEMO-CBE-20'),
    ('Dr. Demo Nithya (Demo)', 'DEMO-0074', 'Demo Medical Council', 'Pediatrics', 'DEMO-CBE-20'),
    ('Dr. Demo Suresh (Demo)', 'DEMO-0075', 'Demo Medical Council', 'ENT', 'DEMO-CBE-20'),

    ('Dr. Demo Meenakshi (Demo)', 'DEMO-0076', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-21'),
    ('Dr. Demo Rajesh (Demo)', 'DEMO-0077', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-21'),
    ('Dr. Demo Kavitha (Demo)', 'DEMO-0078', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-21'),

    ('Dr. Demo Sundar (Demo)', 'DEMO-0079', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-22'),
    ('Dr. Demo Lavanya (Demo)', 'DEMO-0080', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-22'),
    ('Dr. Demo Karthik (Demo)', 'DEMO-0081', 'Demo Medical Council', 'Ophthalmology', 'DEMO-CBE-22')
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

-- 2. Extend directory_search to support 'coimbatore_region' (Coimbatore & surrounding towns)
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
  region_cities text[] := ARRAY['coimbatore', 'pollachi', 'mettupalayam', 'sulur', 'tiruppur', 'avinashi'];
  is_cbe_region boolean := lower(COALESCE(clean_city, '')) IN ('coimbatore_region', 'coimbatore-region', 'in-and-around-coimbatore');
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
    AND (
      clean_city IS NULL
      OR (is_cbe_region AND lower(h.city) = ANY(region_cities))
      OR (NOT is_cbe_region AND lower(h.city) = lower(clean_city))
    )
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
  WHERE (
      clean_city IS NULL
      OR (is_cbe_region AND lower(COALESCE(vd.hospital_city, '')) = ANY(region_cities))
      OR (NOT is_cbe_region AND lower(COALESCE(vd.hospital_city, '')) = lower(clean_city))
    )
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
