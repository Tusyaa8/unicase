import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

function extractPolicyBlock(sql: string, policyName: string): string {
  const regex = new RegExp(`CREATE POLICY ${policyName}\\b[\\s\\S]*?;`, "m");
  const match = sql.match(regex);
  assert.ok(match, `Missing policy ${policyName}`);
  return match[0];
}

test("Migration 000016 removes doctors/doctor_hospitals RLS recursion via SECURITY DEFINER helpers", () => {
  const migrationsDir = path.resolve(process.cwd(), "supabase/migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  assert.ok(
    files.indexOf("20261221000016_fix_doctors_policy_recursion.sql") >
      files.indexOf("20261218000015_mandatory_indian_phone_and_dedupe.sql"),
    "Migration 000016 must be ordered after 20261218000015"
  );

  const sql = fs.readFileSync(
    path.join(migrationsDir, "20261221000016_fix_doctors_policy_recursion.sql"),
    "utf8"
  );

  // Both SECURITY DEFINER helpers defined with safe search_path & STABLE
  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.is_own_doctor_row\(target_doctor_id uuid\)[\s\S]*?LANGUAGE sql[\s\S]*?STABLE[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = public, pg_temp[\s\S]*?FROM public\.doctors d[\s\S]*?d\.id = target_doctor_id[\s\S]*?d\.user_id = auth\.uid\(\)/
  );
  assert.match(
    sql,
    /CREATE OR REPLACE FUNCTION public\.is_hospital_admin_for_doctor\(target_doctor_id uuid\)[\s\S]*?LANGUAGE sql[\s\S]*?STABLE[\s\S]*?SECURITY DEFINER[\s\S]*?SET search_path = public, pg_temp[\s\S]*?FROM public\.doctor_hospitals dh[\s\S]*?dh\.doctor_id = target_doctor_id[\s\S]*?public\.is_hospital_admin_of\(auth\.uid\(\), dh\.hospital_id\)/
  );

  // Least-privilege EXECUTE grants
  for (const fn of [
    "public.is_own_doctor_row(uuid)",
    "public.is_hospital_admin_for_doctor(uuid)",
  ]) {
    assert.ok(sql.includes(`REVOKE ALL ON FUNCTION ${fn} FROM PUBLIC, anon;`));
    assert.ok(sql.includes(`GRANT EXECUTE ON FUNCTION ${fn} TO authenticated;`));
  }

  // All 4 recreated policies must contain zero direct cross-table subqueries or dh.doctor_id = id bug
  const doctorsSelect = extractPolicyBlock(sql, "doctors_select_authorized");
  const dhSelect = extractPolicyBlock(sql, "doctor_hospitals_select_authorized");
  const dhUpdate = extractPolicyBlock(sql, "doctor_hospitals_update_doctor_or_admin");
  const dhInsert = extractPolicyBlock(sql, "doctor_hospitals_insert_doctor_or_admin");

  for (const [name, block] of [
    ["doctors_select_authorized", doctorsSelect],
    ["doctor_hospitals_select_authorized", dhSelect],
    ["doctor_hospitals_update_doctor_or_admin", dhUpdate],
    ["doctor_hospitals_insert_doctor_or_admin", dhInsert],
  ] as const) {
    assert.doesNotMatch(block, /\bEXISTS\b/i, `${name} must not use EXISTS subquery`);
    assert.doesNotMatch(block, /\bFROM\s+public\./i, `${name} must not query another table directly`);
    assert.doesNotMatch(block, /dh\.doctor_id\s*=\s*id\b/i, `${name} must not contain dh.doctor_id = id bug`);
  }

  assert.match(doctorsSelect, /public\.is_hospital_admin_for_doctor\(id\)/);
  assert.match(dhSelect, /public\.is_own_doctor_row\(doctor_id\)/);
  assert.match(dhUpdate, /public\.is_own_doctor_row\(doctor_id\)/);
  assert.match(dhInsert, /status = 'pending'[\s\S]*public\.is_own_doctor_row\(doctor_id\)/);

  // Scope guard: executable SQL does not modify unrelated security objects
  const executableSql = sql
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("--"))
    .join("\n");
  assert.doesNotMatch(executableSql, /\bpatient_consents\b/i);
  assert.doesNotMatch(executableSql, /\bverified_doctors_view\b/i);
  assert.doesNotMatch(executableSql, /\bgenerate_universal_id\b/i);
  assert.doesNotMatch(executableSql, /\baudit_logs\b/i);
  assert.doesNotMatch(executableSql, /GRANT[\s\S]*ON TABLE/i);
});

test("Admin pages log Supabase errors in dev mode and show admin-specific error copy", () => {
  const adminDoctors = fs.readFileSync(
    path.resolve(process.cwd(), "src/pages/AdminDoctorsPage.tsx"),
    "utf8"
  );
  const adminPage = fs.readFileSync(
    path.resolve(process.cwd(), "src/pages/AdminPage.tsx"),
    "utf8"
  );

  assert.doesNotMatch(adminDoctors, /t\.share\.errorLoad/);
  assert.doesNotMatch(adminDoctors, /t\.share\.errorAction/);
  assert.match(adminDoctors, /t\.admin\.errorLoadDoctors/);
  assert.match(adminDoctors, /t\.admin\.errorAction/);
  assert.match(adminDoctors, /import\.meta\.env\.DEV/);

  assert.doesNotMatch(adminPage, /t\.share\.errorLoad/);
  assert.doesNotMatch(adminPage, /t\.share\.errorAction/);
  assert.match(adminPage, /t\.admin\.errorLoadData/);
  assert.match(adminPage, /t\.admin\.errorAction/);
  assert.match(adminPage, /import\.meta\.env\.DEV/);
});
