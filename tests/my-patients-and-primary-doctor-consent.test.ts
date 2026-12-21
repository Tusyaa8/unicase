import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("Migration 000017 enforces privacy, aal2, self-exclusion, audit logging, and least-privilege grants", () => {
  const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  assert.ok(
    files.indexOf("20261221000017_my_patients_and_primary_doctor_consent.sql") >
      files.indexOf("20261221000016_fix_doctors_policy_recursion.sql"),
    "Migration 000017 must be ordered after 20261221000016"
  );

  const sql = fs.readFileSync(
    path.join(migrationsDir, "20261221000017_my_patients_and_primary_doctor_consent.sql"),
    "utf8"
  );
  const executableSql = sql
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("--"))
    .join("\n");

  // Index on patients.primary_doctor_id
  assert.match(executableSql, /CREATE INDEX IF NOT EXISTS idx_patients_primary_doctor_id/i);
  assert.match(executableSql, /CREATE INDEX IF NOT EXISTS idx_patients_primary_doctor_active/i);

  // Must NOT add any broad SELECT policy on patients
  assert.doesNotMatch(executableSql, /CREATE POLICY[\s\S]*?ON\s+public\.patients/i);

  // get_my_patients() security checks, self-exclusion, limited fields, audit log
  assert.match(
    executableSql,
    /CREATE OR REPLACE FUNCTION public\.get_my_patients\(\)[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = public, pg_temp/
  );
  assert.match(executableSql, /NOT public\.is_aal2\(\)/);
  assert.match(executableSql, /NOT public\.is_verified_doctor\(caller_uid\)/);
  assert.match(executableSql, /p\.owner_user_id <> caller_uid/);
  assert.match(executableSql, /'my_patients_list_viewed'/);
  assert.match(executableSql, /REVOKE ALL ON FUNCTION public\.get_my_patients\(\) FROM PUBLIC, anon;/);
  assert.match(executableSql, /GRANT EXECUTE ON FUNCTION public\.get_my_patients\(\) TO authenticated;/);

  // Expired vs waiting vs shared status rules:
  // Revoked grants (status = 'revoked') do NOT match expired_grants (status = 'active' AND expires_at <= now())
  // so after "Stop sharing" the patient immediately returns to 'waiting'.
  assert.match(
    executableSql,
    /expired_grants AS \([\s\S]*?g\.status = 'active'[\s\S]*?g\.expires_at IS NOT NULL[\s\S]*?g\.expires_at <= now\(\)/
  );

  // create_primary_doctor_access_request() security & label
  assert.match(
    executableSql,
    /CREATE OR REPLACE FUNCTION public\.create_primary_doctor_access_request\([\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = public, pg_temp/
  );
  assert.match(executableSql, /NOT public\.can_approve_patient_consent\(target_patient_id\)/);
  assert.match(executableSql, /pat_rec\.primary_doctor_id IS DISTINCT FROM target_doctor_id/);
  assert.match(executableSql, /IF doc_rec\.user_id = pat_rec\.owner_user_id THEN/);
  assert.match(executableSql, /'You chose ' \|\| doc_rec\.display_name \|\| ' as your doctor'/);
  assert.match(executableSql, /'primary_doctor_access_requested'/);
  assert.match(
    executableSql,
    /REVOKE ALL ON FUNCTION public\.create_primary_doctor_access_request\(uuid, uuid\) FROM PUBLIC, anon;/
  );
  assert.match(
    executableSql,
    /GRANT EXECUTE ON FUNCTION public\.create_primary_doctor_access_request\(uuid, uuid\) TO authenticated;/
  );

  // Only non-medical fields returned by get_my_patients
  const returnsBlock = executableSql.match(/RETURNS TABLE \(([\s\S]*?)\)/);
  assert.ok(returnsBlock, "Missing RETURNS TABLE block");
  for (const forbidden of ["blood_group", "allerg", "medicine", "condition", "vital", "diagnosis", "phone", "address", "dob"]) {
    assert.ok(
      !returnsBlock[1].toLowerCase().includes(forbidden),
      `get_my_patients must not return sensitive field matching ${forbidden}`
    );
  }
});

test("Migration 000018 includes active and expired grants while preserving privacy, aal2, self-exclusion, and audit logging", () => {
  const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  assert.ok(
    files.indexOf("20261221000018_my_patients_include_expired_grants.sql") >
      files.indexOf("20261221000017_my_patients_and_primary_doctor_consent.sql"),
    "Migration 000018 must be ordered after 20261221000017"
  );

  const sql = fs.readFileSync(
    path.join(migrationsDir, "20261221000018_my_patients_include_expired_grants.sql"),
    "utf8"
  );
  const executableSql = sql
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("--"))
    .join("\n");

  // Must NOT add any broad SELECT policy on patients
  assert.doesNotMatch(executableSql, /CREATE POLICY[\s\S]*?ON\s+public\.patients/i);

  // matching_patients includes primary_doctor_id OR active/expired grants (status = 'active' AND starts_at <= now())
  // without restricting expires_at in matching_patients so expired grants remain visible.
  const matchingBlock = executableSql.match(/matching_patients AS \(([\s\S]*?)\),\s*active_grants/);
  assert.ok(matchingBlock, "Missing matching_patients CTE");
  assert.match(matchingBlock[1], /p\.primary_doctor_id = doc_id/);
  assert.match(matchingBlock[1], /g\.status = 'active'/);
  assert.match(matchingBlock[1], /g\.starts_at <= now\(\)/);
  assert.doesNotMatch(matchingBlock[1], /g\.expires_at > now\(\)/);
  assert.match(matchingBlock[1], /p\.owner_user_id <> caller_uid/);

  // Security checks, audit log, least privilege grants
  assert.match(
    executableSql,
    /CREATE OR REPLACE FUNCTION public\.get_my_patients\(\)[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = public, pg_temp/
  );
  assert.match(executableSql, /NOT public\.is_aal2\(\)/);
  assert.match(executableSql, /NOT public\.is_verified_doctor\(caller_uid\)/);
  assert.match(executableSql, /'my_patients_list_viewed'/);
  assert.match(executableSql, /REVOKE ALL ON FUNCTION public\.get_my_patients\(\) FROM PUBLIC, anon;/);
  assert.match(executableSql, /GRANT EXECUTE ON FUNCTION public\.get_my_patients\(\) TO authenticated;/);

  // Only non-medical fields returned
  const returnsBlock = executableSql.match(/RETURNS TABLE \(([\s\S]*?)\)/);
  assert.ok(returnsBlock, "Missing RETURNS TABLE block");
  for (const forbidden of ["blood_group", "allerg", "medicine", "condition", "vital", "diagnosis", "phone", "address", "dob"]) {
    assert.ok(
      !returnsBlock[1].toLowerCase().includes(forbidden),
      `get_my_patients must not return sensitive field matching ${forbidden}`
    );
  }
});

test("DoctorPage, RegisterPage, PatientAppPage, and PrimaryDoctorConsentCard uphold consent defaults and privacy", () => {
  const doctorPage = fs.readFileSync(
    path.resolve(process.cwd(), "src/pages/DoctorPage.tsx"),
    "utf8"
  );
  const registerPage = fs.readFileSync(
    path.resolve(process.cwd(), "src/pages/RegisterPage.tsx"),
    "utf8"
  );
  const patientAppPage = fs.readFileSync(
    path.resolve(process.cwd(), "src/pages/PatientAppPage.tsx"),
    "utf8"
  );
  const consentCard = fs.readFileSync(
    path.resolve(process.cwd(), "src/components/share/PrimaryDoctorConsentCard.tsx"),
    "utf8"
  );
  const translations = fs.readFileSync(
    path.resolve(process.cwd(), "src/i18n/translations.ts"),
    "utf8"
  );

  // Tab switcher removed; Find patient search + Scan QR always visible above My patients
  assert.doesNotMatch(doctorPage, /role="tablist"/);
  const findIdx = doctorPage.indexOf('id="doctor-patient-search"');
  const myPatientsIdx = doctorPage.indexOf('aria-labelledby="my-patients-heading"');
  assert.ok(findIdx > 0 && myPatientsIdx > findIdx, "Find patient search must sit above My patients");
  assert.match(doctorPage, /to="\/scan"/);
  assert.match(doctorPage, /find_for_request/);

  // Doctor My patients list calls get_my_patients, includes search + All/Shared/Waiting chips, grey Expired badge
  assert.match(doctorPage, /supabase\.rpc\("get_my_patients"\)/);
  assert.match(doctorPage, /handleQuickAskPermission/);
  assert.match(doctorPage, /via: "my_patients_list"/);
  assert.match(doctorPage, /id="my-patients-filter"/);
  assert.match(doctorPage, /t\.doctor\.filterAll/);
  assert.match(doctorPage, /t\.doctor\.filterShared/);
  assert.match(doctorPage, /t\.doctor\.filterWaiting/);
  assert.match(doctorPage, /bg-\[#EEF1F0\]/); // grey expired badge
  assert.match(doctorPage, /selectedPatientId/);

  // My patients section must not display blood_group or dob
  const myPatientsSection = doctorPage.slice(myPatientsIdx);
  assert.doesNotMatch(myPatientsSection, /blood_group|\.dob\b/);

  // Exact friendly empty state and Yes button copy in translations
  assert.match(
    translations,
    /No patients yet\. When someone chooses you as their doctor, they will appear here\./
  );
  assert.match(
    translations,
    /Yes, allow \{doctor\} to see my records/
  );

  // RegisterPage & PatientAppPage default consent to "no"
  assert.match(registerPage, /decision:\s*"no"/);
  assert.match(registerPage, /PrimaryDoctorConsentCard/);
  assert.match(registerPage, /create_primary_doctor_access_request/);

  assert.match(patientAppPage, /decision:\s*"no"/);
  assert.match(patientAppPage, /PrimaryDoctorConsentCard/);
  assert.match(patientAppPage, /t\.healthCard\.primaryDoctorChangeNote/);
  assert.match(patientAppPage, /to="\/app\/share"/);
  assert.doesNotMatch(patientAppPage, /\.from\("access_grants"\)[\s\S]*?\.update\(/);

  // Consent card offers full Yes/No labels, scope, all 4 durations, and password confirmation
  assert.match(consentCard, /t\.share\.primaryDoctorYesAllow/);
  assert.match(consentCard, /t\.share\.noNotNow/);
  assert.match(consentCard, /value="1d"/);
  assert.match(consentCard, /value="7d"/);
  assert.match(consentCard, /value="30d"/);
  assert.match(consentCard, /value="until_stop"/);
  assert.match(consentCard, /type="password"/);
});
