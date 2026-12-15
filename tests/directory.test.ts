import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { filterDirectoryData, type DirectoryDoctorItem } from "../src/lib/directory";
import type { HospitalRow } from "../src/types/database";

const REQUIRED_COIMBATORE_HOSPITALS = [
  "PSG Hospitals",
  "Kovai Medical Center and Hospital (KMCH)",
  "Coimbatore Medical College Hospital",
  "G. Kuppuswamy Naidu Memorial Hospital",
  "Ganga Hospital",
  "Sri Ramakrishna Hospital",
  "Royal Care Super Speciality Hospital",
  "ESI Hospital Coimbatore",
  "Kongunadu Hospital",
  "Green Valley Clinic (Demo)",
  "Race Course Family Clinic (Demo)",
  "Gandhipuram Community Hospital (Demo)",
] as const;

const OLD_INACTIVE_HOSPITALS: HospitalRow[] = [
  {
    id: "old-1",
    name: "Sunrise General Hospital",
    area: null,
    city: "Coimbatore",
    state: "Tamil Nadu",
    address: null,
    phone: null,
    registration_no: "DEMO-HOSP-01",
    is_demo: true,
    is_active: false,
  },
  {
    id: "old-2",
    name: "Metro Care Clinic",
    area: null,
    city: "Chennai",
    state: "Tamil Nadu",
    address: null,
    phone: null,
    registration_no: "DEMO-HOSP-02",
    is_demo: true,
    is_active: false,
  },
  {
    id: "old-3",
    name: "Green Valley Medical",
    area: null,
    city: "Bengaluru",
    state: "Karnataka",
    address: null,
    phone: null,
    registration_no: "DEMO-HOSP-03",
    is_demo: true,
    is_active: false,
  },
  {
    id: "old-4",
    name: "City Heart Institute",
    area: null,
    city: "Hyderabad",
    state: "Telangana",
    address: null,
    phone: null,
    registration_no: "DEMO-HOSP-04",
    is_demo: true,
    is_active: false,
  },
  {
    id: "old-5",
    name: "Community Health Trust",
    area: null,
    city: "Pune",
    state: "Maharashtra",
    address: null,
    phone: null,
    registration_no: "DEMO-HOSP-05",
    is_demo: true,
    is_active: false,
  },
];

function parseCoimbatoreFixtureFromSql() {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261215000009_phase9_coimbatore_hospitals_directory.sql"
  );
  const seedPath = path.resolve(
    process.cwd(),
    "supabase/seed_coimbatore_directory.sql"
  );
  const migrationSql = fs.readFileSync(migrationPath, "utf8");
  const seedSql = fs.readFileSync(seedPath, "utf8");

  const hospTupleRegex =
    /\('([^']+)',\s*'([^']+)',\s*'Coimbatore',\s*'Tamil Nadu',\s*'(DEMO-CBE-\d+)'\)/g;

  const coimbatoreHospitals: HospitalRow[] = [];
  const regToHospital = new Map<string, HospitalRow>();

  for (const match of migrationSql.matchAll(hospTupleRegex)) {
    const [, name, area, regNo] = match;
    const hospital: HospitalRow = {
      id: `cbe-${regNo.toLowerCase()}`,
      name,
      area,
      city: "Coimbatore",
      state: "Tamil Nadu",
      address: null,
      phone: null,
      registration_no: regNo,
      is_demo: true,
      is_active: true,
    };
    coimbatoreHospitals.push(hospital);
    regToHospital.set(regNo, hospital);
  }

  assert.match(migrationSql, /address\s*=\s*NULL,\s*\n\s*phone\s*=\s*NULL/);
  assert.match(seedSql, /address\s*=\s*NULL,\s*\n\s*phone\s*=\s*NULL/);

  const docTupleRegex =
    /\('([^']+)',\s*'(DEMO-\d+)',\s*'([^']+)',\s*'([^']+)',\s*'(DEMO-CBE-\d+)'\)/g;

  const coimbatoreDoctors: DirectoryDoctorItem[] = [];
  for (const match of migrationSql.matchAll(docTupleRegex)) {
    const [, displayName, regNo, _council, specialty, hospReg] = match;
    const hosp = regToHospital.get(hospReg);
    assert.ok(hosp, `Doctor ${regNo} must map to a Coimbatore hospital`);
    coimbatoreDoctors.push({
      doctor_id: `doc-${regNo.toLowerCase()}`,
      display_name: displayName,
      specialty,
      is_demo: true,
      hospital_id: hosp.id,
      hospital_name: hosp.name,
      hospital_area: hosp.area ?? null,
      hospital_city: hosp.city,
      hospital_state: hosp.state,
      doctor_user_id: null,
      status: "verified",
    });
  }

  return {
    migrationSql,
    seedSql,
    coimbatoreHospitals,
    coimbatoreDoctors,
  };
}

test("SQL migration and seed define exact Coimbatore hospitals, hide old demo hospitals, and have no address/phone", () => {
  const { migrationSql, seedSql, coimbatoreHospitals, coimbatoreDoctors } =
    parseCoimbatoreFixtureFromSql();

  assert.equal(coimbatoreHospitals.length, 12);
  assert.deepEqual(
    coimbatoreHospitals.map((h) => h.name),
    [...REQUIRED_COIMBATORE_HOSPITALS]
  );

  for (const h of coimbatoreHospitals) {
    assert.equal(h.city, "Coimbatore");
    assert.equal(h.state, "Tamil Nadu");
    assert.equal(h.address, null);
    assert.equal(h.phone, null);
    assert.equal(h.is_active, true);
    assert.equal(h.is_demo, true);
    assert.ok(seedSql.includes(`'${h.name}'`), `Seed SQL missing ${h.name}`);
  }

  for (const oldReg of [
    "DEMO-HOSP-01",
    "DEMO-HOSP-02",
    "DEMO-HOSP-03",
    "DEMO-HOSP-04",
    "DEMO-HOSP-05",
  ]) {
    assert.ok(
      migrationSql.includes(oldReg) && seedSql.includes(oldReg),
      `Missing deactivation for ${oldReg}`
    );
  }

  assert.match(migrationSql, /h\.is_active\s*=\s*true/);
  assert.match(migrationSql, /d\.status\s*=\s*'verified'/);

  // Every Coimbatore hospital has exactly 3 clearly invented demo doctors
  assert.equal(coimbatoreDoctors.length, 36);
  for (const h of coimbatoreHospitals) {
    const docsAtHosp = coimbatoreDoctors.filter((d) => d.hospital_id === h.id);
    assert.equal(
      docsAtHosp.length,
      3,
      `Expected 3 demo doctors at ${h.name}, got ${docsAtHosp.length}`
    );
    for (const d of docsAtHosp) {
      assert.ok(
        d.display_name.startsWith("Dr. Demo ") &&
          d.display_name.endsWith("(Demo)"),
        `Doctor name must be clearly invented demo name: ${d.display_name}`
      );
    }
  }
});

test("inactive hospitals and their doctors are never returned by directory filtering", () => {
  const { coimbatoreHospitals, coimbatoreDoctors } =
    parseCoimbatoreFixtureFromSql();

  const inactiveDoctors: DirectoryDoctorItem[] = OLD_INACTIVE_HOSPITALS.map(
    (h, idx) => ({
      doctor_id: `old-doc-${idx + 1}`,
      display_name: `Dr. Old Demo ${idx + 1}`,
      specialty: "General Medicine",
      is_demo: true,
      hospital_id: h.id,
      hospital_name: h.name,
      hospital_area: null,
      hospital_city: h.city,
      hospital_state: h.state,
      doctor_user_id: null,
      status: "verified",
    })
  );

  const allCitiesResult = filterDirectoryData(
    [...OLD_INACTIVE_HOSPITALS, ...coimbatoreHospitals],
    [...inactiveDoctors, ...coimbatoreDoctors],
    {}
  );

  assert.equal(
    allCitiesResult.hospitals.some((h) => h.is_active === false),
    false
  );
  assert.equal(
    allCitiesResult.hospitals.some((h) => h.name === "Sunrise General Hospital"),
    false
  );
  assert.equal(
    allCitiesResult.doctors.some((d) =>
      d.doctor_id.startsWith("old-doc-")
    ),
    false
  );

  // Even direct search by old inactive hospital name or city must return nothing for it
  const searchOldHospital = filterDirectoryData(
    [...OLD_INACTIVE_HOSPITALS, ...coimbatoreHospitals],
    [...inactiveDoctors, ...coimbatoreDoctors],
    { q: "Sunrise General Hospital" }
  );
  assert.equal(searchOldHospital.hospitals.length, 0);
  assert.equal(searchOldHospital.doctors.length, 0);
});

test("every Coimbatore hospital has verified doctors and unverified doctors are excluded", () => {
  const { coimbatoreHospitals, coimbatoreDoctors } =
    parseCoimbatoreFixtureFromSql();

  const pendingDoctor: DirectoryDoctorItem = {
    doctor_id: "pending-doc-1",
    display_name: "Dr. Pending Applicant",
    specialty: "Cardiology",
    is_demo: false,
    hospital_id: coimbatoreHospitals[0].id,
    hospital_name: coimbatoreHospitals[0].name,
    hospital_area: coimbatoreHospitals[0].area ?? null,
    hospital_city: "Coimbatore",
    hospital_state: "Tamil Nadu",
    doctor_user_id: null,
    status: "pending",
  };

  const coimbatoreResult = filterDirectoryData(
    coimbatoreHospitals,
    [...coimbatoreDoctors, pendingDoctor],
    { city: "Coimbatore" }
  );

  assert.equal(coimbatoreResult.hospitals.length, 12);
  assert.equal(
    coimbatoreResult.doctors.some((d) => d.doctor_id === "pending-doc-1"),
    false
  );

  for (const h of coimbatoreResult.hospitals) {
    const docs = coimbatoreResult.doctors.filter((d) => d.hospital_id === h.id);
    assert.ok(
      docs.length >= 3,
      `Coimbatore hospital ${h.name} should have at least 3 verified doctors`
    );
  }
});

test("city and q search filter hospitals and doctors across name, area, specialty, and doctor name", () => {
  const { coimbatoreHospitals, coimbatoreDoctors } =
    parseCoimbatoreFixtureFromSql();

  const otherCityHospital: HospitalRow = {
    id: "chn-active-1",
    name: "Adyar Active Hospital",
    area: "Adyar",
    city: "Chennai",
    state: "Tamil Nadu",
    address: null,
    phone: null,
    registration_no: "ACT-CHN-01",
    is_demo: false,
    is_active: true,
  };
  const otherCityDoctor: DirectoryDoctorItem = {
    doctor_id: "chn-doc-1",
    display_name: "Dr. Kavya Active",
    specialty: "General Medicine",
    is_demo: false,
    hospital_id: otherCityHospital.id,
    hospital_name: otherCityHospital.name,
    hospital_area: otherCityHospital.area ?? null,
    hospital_city: "Chennai",
    hospital_state: "Tamil Nadu",
    doctor_user_id: "user-chn-1",
    status: "verified",
  };

  const allHospitals = [...coimbatoreHospitals, otherCityHospital];
  const allDoctors = [...coimbatoreDoctors, otherCityDoctor];

  // City filter: Coimbatore excludes Chennai
  const onlyCbe = filterDirectoryData(allHospitals, allDoctors, {
    city: "Coimbatore",
  });
  assert.equal(onlyCbe.hospitals.length, 12);
  assert.equal(
    onlyCbe.hospitals.some((h) => h.id === "chn-active-1"),
    false
  );

  // Other cities view includes active non-Coimbatore hospital
  const showOtherCities = filterDirectoryData(allHospitals, allDoctors, {
    city: null,
  });
  assert.equal(showOtherCities.hospitals.length, 13);

  // Area search
  const areaSearch = filterDirectoryData(allHospitals, allDoctors, {
    city: "Coimbatore",
    q: "Peelamedu",
  });
  assert.equal(areaSearch.hospitals.length, 1);
  assert.equal(areaSearch.hospitals[0].name, "PSG Hospitals");
  assert.equal(areaSearch.doctors.length, 3);

  // Doctor name search returns matching doctor and their hospital
  const doctorNameSearch = filterDirectoryData(allHospitals, allDoctors, {
    city: "Coimbatore",
    q: "Dr. Demo Lakshmi",
  });
  assert.equal(doctorNameSearch.hospitals.length, 1);
  assert.equal(doctorNameSearch.hospitals[0].name, "PSG Hospitals");
  assert.equal(doctorNameSearch.doctors.length, 1);
  assert.equal(
    doctorNameSearch.doctors[0].display_name,
    "Dr. Demo Lakshmi (Demo)"
  );

  // Specialty search returns hospitals & doctors matching specialty
  const specialtySearch = filterDirectoryData(allHospitals, allDoctors, {
    city: "Coimbatore",
    q: "Orthopedics",
  });
  assert.ok(specialtySearch.hospitals.length >= 2);
  assert.ok(
    specialtySearch.doctors.every((d) =>
      d.specialty.toLowerCase().includes("orthopedics")
    )
  );
});

test("migration 000010 adds 10 hospitals and 30 demo doctors in and around Coimbatore and supports coimbatore_region", () => {
  const aroundPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261215000010_phase9_around_coimbatore_directory.sql"
  );
  const seedPath = path.resolve(
    process.cwd(),
    "supabase/seed_coimbatore_directory.sql"
  );
  const aroundSql = fs.readFileSync(aroundPath, "utf8");
  const seedSql = fs.readFileSync(seedPath, "utf8");

  const tupleRegex =
    /\('([^']+)',\s*'([^']+)',\s*'([^']+)',\s*'Tamil Nadu',\s*'(DEMO-CBE-\d+)'\)/g;

  const addedHospitals: HospitalRow[] = [];
  const addedDoctors: DirectoryDoctorItem[] = [];
  const regMap = new Map<string, HospitalRow>();

  for (const match of aroundSql.matchAll(tupleRegex)) {
    const [, name, area, city, regNo] = match;
    const h: HospitalRow = {
      id: `cbe-${regNo.toLowerCase()}`,
      name,
      area,
      city,
      state: "Tamil Nadu",
      address: null,
      phone: null,
      registration_no: regNo,
      is_demo: true,
      is_active: true,
    };
    addedHospitals.push(h);
    regMap.set(regNo, h);
    assert.ok(seedSql.includes(`'${name}'`), `Seed SQL missing ${name}`);
  }

  assert.equal(addedHospitals.length, 10);

  const docTupleRegex =
    /\('([^']+)',\s*'(DEMO-\d+)',\s*'([^']+)',\s*'([^']+)',\s*'(DEMO-CBE-\d+)'\)/g;
  for (const match of aroundSql.matchAll(docTupleRegex)) {
    const [, displayName, regNo, _council, specialty, hospReg] = match;
    const hosp = regMap.get(hospReg);
    assert.ok(hosp, `Doctor ${regNo} must map to hospital ${hospReg}`);
    addedDoctors.push({
      doctor_id: `doc-${regNo.toLowerCase()}`,
      display_name: displayName,
      specialty,
      is_demo: true,
      hospital_id: hosp.id,
      hospital_name: hosp.name,
      hospital_area: hosp.area ?? null,
      hospital_city: hosp.city,
      hospital_state: hosp.state,
      doctor_user_id: null,
      status: "verified",
    });
  }

  assert.equal(addedDoctors.length, 30);

  const outsideChennai: HospitalRow = {
    id: "chn-1",
    name: "Chennai Metro Hospital",
    area: "T. Nagar",
    city: "Chennai",
    state: "Tamil Nadu",
    address: null,
    phone: null,
    registration_no: "ACT-CHN-99",
    is_demo: false,
    is_active: true,
  };

  const regionRes = filterDirectoryData(
    [...addedHospitals, outsideChennai],
    addedDoctors,
    { city: "coimbatore_region" }
  );

  assert.equal(regionRes.hospitals.length, 10);
  assert.equal(
    regionRes.hospitals.some((h) => h.city === "Chennai"),
    false
  );
  assert.ok(regionRes.hospitals.some((h) => h.city === "Pollachi"));
  assert.ok(regionRes.hospitals.some((h) => h.city === "Sulur"));
  assert.ok(regionRes.hospitals.some((h) => h.city === "Mettupalayam"));
  assert.ok(regionRes.hospitals.some((h) => h.city === "Tiruppur"));
  assert.ok(regionRes.hospitals.some((h) => h.city === "Avinashi"));
});

