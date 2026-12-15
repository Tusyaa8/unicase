-- ============================================================================
-- UniCase Idempotent Coimbatore & Region Directory Seed (Safe to re-run anytime)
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
    ('Gandhipuram Community Hospital (Demo)', 'Gandhipuram', 'Coimbatore', 'Tamil Nadu', 'DEMO-CBE-12'),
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
    ('Dr. Demo Gokul (Demo)', 'DEMO-0051', 'Demo Medical Council', 'Cardiology', 'DEMO-CBE-12'),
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
  RETURNING id, hospital_id
)
INSERT INTO public.doctor_hospitals (doctor_id, hospital_id)
SELECT ud.id, ud.hospital_id
FROM upserted_doctors ud
WHERE ud.hospital_id IS NOT NULL
ON CONFLICT (doctor_id, hospital_id) DO NOTHING;
