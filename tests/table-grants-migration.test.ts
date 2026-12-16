import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("Migration 000012 enforces least-privilege table grants, locks down anon & generators, blocks self-role escalation, and configures default privileges", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261216000012_fix_table_grants_and_privileges.sql"
  );
  const sql = fs.readFileSync(migrationPath, "utf8");

  // 1. Revokes TRUNCATE, REFERENCES, TRIGGER from anon & authenticated
  assert.match(
    sql,
    /REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;/
  );

  // 2. Append-only & soft-delete table rules
  assert.match(
    sql,
    /GRANT SELECT, INSERT, UPDATE\s+ON TABLE public\.patients TO authenticated;/
  );
  assert.doesNotMatch(
    sql,
    /GRANT[^;]*DELETE[^;]*ON TABLE public\.patients/
  );
  assert.match(
    sql,
    /GRANT SELECT, INSERT\s+ON TABLE public\.audit_logs TO authenticated;/
  );
  assert.doesNotMatch(
    sql,
    /GRANT[^;]*(UPDATE|DELETE)[^;]*ON TABLE public\.audit_logs/
  );
  assert.match(
    sql,
    /REVOKE ALL ON TABLE public\.issued_universal_ids FROM PUBLIC, anon, authenticated;/
  );

  // 3. Zero table grants to anon; only get_public_prescription(text) granted to anon
  assert.doesNotMatch(sql, /GRANT[^;]+ON TABLE[^;]+TO[^;]*anon/);
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.get_public_prescription\(text\) TO anon, authenticated;/
  );

  // 4. Profiles self-role update restriction
  assert.match(sql, /OLD\.id = auth\.uid\(\) AND \(NEW\.role IS DISTINCT FROM OLD\.role\)/);
  assert.match(sql, /role = public\.current_user_role\(\)/);

  // 5. generate_universal_id locked down; RLS helpers granted EXECUTE to authenticated
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.generate_universal_id\(\) FROM PUBLIC, anon, authenticated;/
  );
  for (const fn of [
    "has_role(uuid, public.user_role)",
    "is_verified_doctor(uuid)",
    "is_guardian_of(uuid)",
    "has_active_grant(uuid, text)",
    "is_hospital_admin_of(uuid, uuid)",
  ]) {
    assert.ok(
      sql.includes(`GRANT EXECUTE ON FUNCTION public.${fn} TO authenticated;`),
      `Missing EXECUTE grant for ${fn}`
    );
  }

  // 6. ALTER DEFAULT PRIVILEGES present
  assert.match(
    sql,
    /ALTER DEFAULT PRIVILEGES IN SCHEMA public[\s\S]*REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLES FROM PUBLIC, anon, authenticated;/
  );
  assert.match(
    sql,
    /ALTER DEFAULT PRIVILEGES IN SCHEMA public[\s\S]*GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;/
  );
});
