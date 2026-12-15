-- ============================================================================
-- UniCase Idempotent Coimbatore Directory Seed (Safe to re-run anytime)
-- ============================================================================

UPDATE public.hospitals
SET is_active = false
WHERE registration_no IN (
  'DEMO-HOSP-01',
  'DEMO-HOSP-02',
  'DEMO-HOSP-03',
  'DEMO-HOSP-04',
  'DEMO-HOSP-05'
);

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
  RETURNING id, hospital_id
)
INSERT INTO public.doctor_hospitals (doctor_id, hospital_id)
SELECT ud.id, ud.hospital_id
FROM upserted_doctors ud
WHERE ud.hospital_id IS NOT NULL
ON CONFLICT (doctor_id, hospital_id) DO NOTHING;
