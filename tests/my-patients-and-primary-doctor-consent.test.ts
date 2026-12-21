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

  // Doctor My patients tab calls get_my_patients and uses one-tap access_requests insert
  assert.match(doctorPage, /supabase\.rpc\("get_my_patients"\)/);
  assert.match(doctorPage, /t\.doctor\.myPatientsTab/);
  assert.match(doctorPage, /handleQuickAskPermission/);
  assert.match(doctorPage, /via: "my_patients_tab"/);

  // My patients tab section must not display blood_group or dob
  const myPatientsSection = doctorPage.slice(
    doctorPage.indexOf('{activeTab === "my_patients" && ('),
    doctorPage.indexOf('{activeTab === "find" && (')
  );
  assert.doesNotMatch(myPatientsSection, /blood_group|\.dob\b/);

  // RegisterPage & PatientAppPage default consent to "no"
  assert.match(registerPage, /decision:\s*"no"/);
  assert.match(registerPage, /PrimaryDoctorConsentCard/);
  assert.match(registerPage, /create_primary_doctor_access_request/);

  assert.match(patientAppPage, /decision:\s*"no"/);
  assert.match(patientAppPage, /PrimaryDoctorConsentCard/);
  assert.match(patientAppPage, /t\.healthCard\.primaryDoctorChangeNote/);
  assert.match(patientAppPage, /to="\/app\/share"/);
  assert.doesNotMatch(patientAppPage, /\.from\("access_grants"\)[\s\S]*?\.update\(/);

  // Consent card offers Yes/No, scope, all 4 durations, and password confirmation
  assert.match(consentCard, /t\.common\.yesAllow/);
  assert.match(consentCard, /t\.share\.noNotNow/);
  assert.match(consentCard, /value="1d"/);
  assert.match(consentCard, /value="7d"/);
  assert.match(consentCard, /value="30d"/);
  assert.match(consentCard, /value="until_stop"/);
  assert.match(consentCard, /type="password"/);
});
