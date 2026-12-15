import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  applyHospitalApplicationDecision,
  applyHospitalApplicationSubmission,
  canDecideHospitalApplication,
  type InMemoryHospitalState,
} from "../src/lib/hospital-applications";
import type { UserRole } from "../src/types/database";

function createTestState(): InMemoryHospitalState {
  return {
    hospitals: [
      {
        id: "hosp-existing-1",
        name: "PSG Hospitals",
        area: "Peelamedu",
        city: "Coimbatore",
        state: "Tamil Nadu",
        address: null,
        phone: null,
        registration_no: "DEMO-CBE-01",
        is_demo: true,
        is_active: true,
      },
    ],
    hospitalAdmins: [],
    profiles: [
      { id: "user-patient-1", role: "patient", hospital_id: null },
      { id: "user-patient-2", role: "patient", hospital_id: null },
      { id: "user-doctor-1", role: "doctor", hospital_id: "hosp-existing-1" },
      { id: "user-super-admin-1", role: "super_admin", hospital_id: null },
    ],
    applications: [],
    auditActions: [],
    notifications: [],
  };
}

test("Phase 10 SQL migration enforces super_admin-only decision, non-self approval, role promotion on approve only, and one hospital per admin", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261215000011_phase10_hospital_accounts.sql"
  );
  const sql = fs.readFileSync(migrationPath, "utf8");

  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.hospital_admins/);
  assert.match(sql, /user_id uuid NOT NULL UNIQUE REFERENCES public\.profiles\(id\)/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.hospital_applications/);
  assert.match(sql, /hospital_applications_update_super_admin/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.approve_hospital_application/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.reject_hospital_application/);
  assert.match(sql, /app_rec\.applicant_user_id = caller_uid/);
  assert.match(sql, /NOT public\.has_role\(caller_uid, 'super_admin'\)/);
  assert.match(sql, /role = 'hospital_admin'/);
  assert.match(sql, /char_length\(clean_reason\) < 3/);
  assert.match(sql, /INSERT INTO public\.audit_logs/);
  assert.match(sql, /INSERT INTO public\.notifications/);
});

test("only SUPER_ADMIN can decide hospital applications (non-super-admin roles are rejected)", () => {
  const nonSuperAdminRoles: UserRole[] = [
    "patient",
    "guardian",
    "doctor",
    "nurse",
    "hospital_admin",
  ];

  for (const role of nonSuperAdminRoles) {
    const res = canDecideHospitalApplication(
      { userId: "actor-other", role },
      { applicant_user_id: "user-patient-1", status: "pending" },
      "approved"
    );
    assert.equal(res.ok, false);
    if (!res.ok) {
      assert.equal(res.code, "not_super_admin");
    }

    const rejectRes = canDecideHospitalApplication(
      { userId: "actor-other", role },
      { applicant_user_id: "user-patient-1", status: "pending" },
      "rejected",
      "Missing license"
    );
    assert.equal(rejectRes.ok, false);
    if (!rejectRes.ok) {
      assert.equal(rejectRes.code, "not_super_admin");
    }
  }
});

test("an applicant cannot approve or reject themselves, even with super_admin role", () => {
  const state = createTestState();

  // Super admin submits an application for themselves
  const { application, applicantRoleAfterSubmit } =
    applyHospitalApplicationSubmission(state, "user-super-admin-1", {
      mode: "new",
      hospitalId: null,
      newHospitalName: "Self Approval Clinic",
      city: "Coimbatore",
      registrationNo: "REG-SELF-01",
      contactPerson: "Self Applicant",
      contactPhone: "+91 98765 00000",
      contactEmail: "self@clinic.org",
      documentPath: "user-super-admin-1/reg-doc.pdf",
    });

  assert.equal(applicantRoleAfterSubmit, "super_admin");
  assert.equal(application.status, "pending");

  assert.throws(
    () =>
      applyHospitalApplicationDecision(
        state,
        { userId: "user-super-admin-1", role: "super_admin" },
        application.id,
        "approved"
      ),
    /cannot approve or reject their own/i
  );

  assert.throws(
    () =>
      applyHospitalApplicationDecision(
        state,
        { userId: "user-super-admin-1", role: "super_admin" },
        application.id,
        "rejected",
        "Testing self reject"
      ),
    /cannot approve or reject their own/i
  );

  // Status remained pending and no hospital_admin row was created
  assert.equal(application.status, "pending");
  assert.equal(state.hospitalAdmins.length, 0);
});

test("applicant stays PATIENT on submission and rejection, and role changes to HOSPITAL_ADMIN only on approval", () => {
  const state = createTestState();

  // 1. Submit unlisted hospital application as patient
  const { application: app1, applicantRoleAfterSubmit } =
    applyHospitalApplicationSubmission(state, "user-patient-1", {
      mode: "new",
      hospitalId: null,
      newHospitalName: "Sulur Heritage Medical Center",
      city: "Sulur",
      registrationNo: "TN-CBE-8821",
      contactPerson: "Anand Kumar",
      contactPhone: "+91 98765 11111",
      contactEmail: "admin@sulurmedical.org",
      documentPath: "user-patient-1/certificate.pdf",
    });

  // Stays patient until approved
  assert.equal(applicantRoleAfterSubmit, "patient");
  assert.equal(
    state.profiles.find((p) => p.id === "user-patient-1")?.role,
    "patient"
  );
  assert.equal(app1.status, "pending");

  // Non-super-admin (e.g. doctor) cannot approve
  assert.throws(
    () =>
      applyHospitalApplicationDecision(
        state,
        { userId: "user-doctor-1", role: "doctor" },
        app1.id,
        "approved"
      ),
    /Only a super_admin/i
  );
  assert.equal(
    state.profiles.find((p) => p.id === "user-patient-1")?.role,
    "patient"
  );

  // Rejecting without reason fails
  assert.throws(
    () =>
      applyHospitalApplicationDecision(
        state,
        { userId: "user-super-admin-1", role: "super_admin" },
        app1.id,
        "rejected",
        "  "
      ),
    /rejection reason is required/i
  );

  // Rejecting with reason keeps role as patient
  applyHospitalApplicationDecision(
    state,
    { userId: "user-super-admin-1", role: "super_admin" },
    app1.id,
    "rejected",
    "Seal is unreadable, please re-upload."
  );
  assert.equal(app1.status, "rejected");
  assert.equal(app1.rejection_reason, "Seal is unreadable, please re-upload.");
  assert.equal(
    state.profiles.find((p) => p.id === "user-patient-1")?.role,
    "patient"
  );
  assert.equal(state.hospitalAdmins.length, 0);

  // 2. Patient submits a new valid application and super_admin approves it
  const { application: app2 } = applyHospitalApplicationSubmission(
    state,
    "user-patient-1",
    {
      mode: "new",
      hospitalId: null,
      newHospitalName: "Sulur Heritage Medical Center",
      city: "Sulur",
      registrationNo: "TN-CBE-8821",
      contactPerson: "Anand Kumar",
      contactPhone: "+91 98765 11111",
      contactEmail: "admin@sulurmedical.org",
      documentPath: "user-patient-1/certificate-clear.pdf",
    }
  );
  // Still patient before approval
  assert.equal(
    state.profiles.find((p) => p.id === "user-patient-1")?.role,
    "patient"
  );

  applyHospitalApplicationDecision(
    state,
    { userId: "user-super-admin-1", role: "super_admin" },
    app2.id,
    "approved"
  );

  // Role changed to hospital_admin, hospital created as active, HospitalAdmin created, notification + audit added
  const updatedProfile = state.profiles.find((p) => p.id === "user-patient-1");
  assert.equal(updatedProfile?.role, "hospital_admin");
  assert.ok(updatedProfile?.hospital_id);

  const createdHospital = state.hospitals.find(
    (h) => h.id === updatedProfile?.hospital_id
  );
  assert.ok(createdHospital);
  assert.equal(createdHospital.name, "Sulur Heritage Medical Center");
  assert.equal(createdHospital.city, "Sulur");
  assert.equal(createdHospital.is_active, true);
  assert.equal(createdHospital.is_demo, false);

  assert.equal(state.hospitalAdmins.length, 1);
  assert.equal(state.hospitalAdmins[0].user_id, "user-patient-1");
  assert.equal(state.hospitalAdmins[0].hospital_id, createdHospital.id);

  assert.ok(
    state.notifications.some(
      (n) =>
        n.user_id === "user-patient-1" && n.type === "hospital_application_approved"
    )
  );
  assert.ok(state.auditActions.includes("hospital_application_approved"));

  // A user administers only one hospital in this version
  assert.throws(
    () =>
      applyHospitalApplicationSubmission(state, "user-patient-1", {
        mode: "existing",
        hospitalId: "hosp-existing-1",
        newHospitalName: "",
        city: "Coimbatore",
        registrationNo: "DEMO-CBE-01",
        contactPerson: "Anand Kumar",
        contactPhone: "+91 98765 11111",
        contactEmail: "admin@psg.org",
        documentPath: "user-patient-1/second.pdf",
      }),
    /already administers a hospital/i
  );
});
