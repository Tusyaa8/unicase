import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  createPatientStep2Schema,
  createSignupSchema,
  mapRegistrationError,
  normalizeIndianMobile,
} from "../src/lib/phone.ts";

const MESSAGES = {
  emailExists: "This email already has an account. Try signing in.",
  phoneExists: "This phone number is already used by another account.",
  invalidPhone: "Please enter a 10-digit mobile number.",
  duplicateAdult:
    "An adult Health Card with this name, date of birth, and phone number already exists.",
  duplicateDependent:
    "A dependent Health Card with this name and birth date already exists under your account.",
  fallback: "We could not save your Health Card right now.",
};

describe("normalizeIndianMobile", () => {
  it("normalizes valid Indian mobile formats to +91XXXXXXXXXX", () => {
    assert.equal(normalizeIndianMobile("9876543210"), "+919876543210");
    assert.equal(normalizeIndianMobile("6000000000"), "+916000000000");
    assert.equal(normalizeIndianMobile("71234 56789"), "+917123456789");
    assert.equal(normalizeIndianMobile("09876543210"), "+919876543210");
    assert.equal(normalizeIndianMobile("919876543210"), "+919876543210");
    assert.equal(normalizeIndianMobile("+91 98765-43210"), "+919876543210");
    assert.equal(normalizeIndianMobile("00918765432109"), "+918765432109");
  });

  it("rejects numbers that do not start with 6-9 or have invalid length/characters", () => {
    assert.equal(normalizeIndianMobile(""), null);
    assert.equal(normalizeIndianMobile(null), null);
    assert.equal(normalizeIndianMobile("5876543210"), null);
    assert.equal(normalizeIndianMobile("1234567890"), null);
    assert.equal(normalizeIndianMobile("987654321"), null);
    assert.equal(normalizeIndianMobile("98765432101"), null);
    assert.equal(normalizeIndianMobile("98765abc10"), null);
    assert.equal(normalizeIndianMobile("+14155551234"), null);
  });
});

describe("zod registration schemas", () => {
  const signupSchema = createSignupSchema({
    nameRequired: "Please enter your full name.",
    phoneInvalid: MESSAGES.invalidPhone,
    emailInvalid: "Please enter a valid email address.",
    passwordTooShort: "Use at least 8 characters.",
  });

  it("requires and normalizes Indian mobile on sign-up", () => {
    const ok = signupSchema.safeParse({
      accountName: "Lakshmi Narayanan",
      phone: "98765 43210",
      email: "lakshmi@example.com",
      password: "password123",
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.phone, "+919876543210");
    }

    const missing = signupSchema.safeParse({
      accountName: "Lakshmi Narayanan",
      phone: "",
      email: "lakshmi@example.com",
      password: "password123",
    });
    assert.equal(missing.success, false);
    if (!missing.success) {
      assert.equal(missing.error.issues[0]?.message, MESSAGES.invalidPhone);
    }

    const badPrefix = signupSchema.safeParse({
      accountName: "Lakshmi Narayanan",
      phone: "5123456789",
      email: "lakshmi@example.com",
      password: "password123",
    });
    assert.equal(badPrefix.success, false);
    if (!badPrefix.success) {
      assert.equal(badPrefix.error.issues[0]?.message, MESSAGES.invalidPhone);
    }
  });

  const step2Schema = createPatientStep2Schema({
    nameRequired: "Please enter the full name.",
    dobRequired: "Please choose the date of birth.",
    dobFuture: "Date of birth cannot be in the future.",
    phoneInvalid: MESSAGES.invalidPhone,
    todayIso: "2026-12-18",
  });

  it("requires valid phone for adults but exempts babies and dependents", () => {
    const adultMissingPhone = step2Schema.safeParse({
      patientName: "Meenakshi Sundaram",
      dob: "1960-05-10",
      isMinor: false,
      phone: "",
    });
    assert.equal(adultMissingPhone.success, false);
    if (!adultMissingPhone.success) {
      assert.equal(adultMissingPhone.error.issues[0]?.path[0], "phone");
      assert.equal(
        adultMissingPhone.error.issues[0]?.message,
        MESSAGES.invalidPhone
      );
    }

    const adultValid = step2Schema.safeParse({
      patientName: "Meenakshi Sundaram",
      dob: "1960-05-10",
      isMinor: false,
      phone: "+91 98422 12345",
    });
    assert.equal(adultValid.success, true);

    const babyNoPhone = step2Schema.safeParse({
      patientName: "Baby Kavya",
      dob: "2026-12-01",
      isMinor: true,
      phone: "",
    });
    assert.equal(babyNoPhone.success, true);
  });
});

describe("mapRegistrationError", () => {
  it("maps duplicate email to friendly sign-in prompt", () => {
    assert.equal(
      mapRegistrationError(
        { message: "User already registered" },
        "signup",
        MESSAGES
      ),
      MESSAGES.emailExists
    );
  });

  it("maps SQLSTATE 23505 unique violations to exact friendly messages", () => {
    assert.equal(
      mapRegistrationError(
        {
          code: "23505",
          message:
            'duplicate key value violates unique constraint "idx_profiles_phone_unique"',
        },
        "signup",
        MESSAGES
      ),
      MESSAGES.phoneExists
    );

    assert.equal(
      mapRegistrationError(
        {
          code: "23505",
          message:
            'duplicate key value violates unique constraint "idx_patients_adult_unique"',
        },
        "create_card",
        MESSAGES
      ),
      MESSAGES.duplicateAdult
    );

    assert.equal(
      mapRegistrationError(
        {
          code: "23505",
          message:
            'duplicate key value violates unique constraint "idx_patients_dependent_unique"',
        },
        "create_card",
        MESSAGES
      ),
      MESSAGES.duplicateDependent
    );
  });

  it("maps SQLSTATE 23514 check violations and Auth trigger wrapper error", () => {
    assert.equal(
      mapRegistrationError(
        {
          code: "23514",
          message:
            'new row for relation "patients" violates check constraint "chk_patients_adult_phone_format"',
        },
        "create_card",
        MESSAGES
      ),
      MESSAGES.invalidPhone
    );

    assert.equal(
      mapRegistrationError(
        { message: "Database error saving new user" },
        "signup",
        MESSAGES
      ),
      MESSAGES.phoneExists
    );
  });
});

describe("migration 20261218000015_mandatory_indian_phone_and_dedupe.sql", () => {
  const sqlPath = path.resolve(
    "supabase/migrations/20261218000015_mandatory_indian_phone_and_dedupe.sql"
  );
  const sql = fs.readFileSync(sqlPath, "utf8");

  it("includes pre-flight audit queries, CHECK constraints, UNIQUE indexes, and updated functions", () => {
    assert.match(sql, /READ-ONLY PRE-FLIGHT REPORT QUERIES/);
    assert.match(sql, /chk_profiles_phone_format/);
    assert.match(sql, /chk_patients_adult_phone_format/);
    assert.match(sql, /idx_profiles_phone_unique/);
    assert.match(sql, /idx_patients_adult_unique/);
    assert.match(sql, /idx_patients_dependent_unique/);
    assert.match(sql, /CREATE OR REPLACE FUNCTION public\.handle_new_user\(\)/);
    assert.match(
      sql,
      /CREATE OR REPLACE FUNCTION public\.create_patient_health_card\(/
    );
    assert.match(sql, /ERRCODE = '23505'/);
    assert.match(sql, /ERRCODE = '23514'/);
  });

  it("keeps generate_universal_id() and normalize_indian_mobile() revoked from PUBLIC, anon, authenticated", () => {
    assert.match(
      sql,
      /REVOKE ALL ON FUNCTION public\.generate_universal_id\(\) FROM PUBLIC, anon, authenticated;/
    );
    assert.match(
      sql,
      /REVOKE ALL ON FUNCTION public\.normalize_indian_mobile\(text\) FROM PUBLIC, anon, authenticated;/
    );
    assert.doesNotMatch(sql, /DELETE FROM public\.(profiles|patients)/i);
  });
});
