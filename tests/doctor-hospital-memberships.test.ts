import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  applyDoctorHospitalRequest,
  applyDoctorSignupWithHospital,
  applyHospitalDoctorDecision,
  applyHospitalDoctorRemoval,
  applySuperAdminDoctorApproval,
  doctorStillHasPersonalPatientGrant,
  listDirectoryDoctorsWithActiveMembership,
  listHospitalDoctorRequestsForAdmin,
  type InMemoryHospitalMembershipState,
} from "../src/lib/hospital-memberships";

function createTestState(): InMemoryHospitalMembershipState {
  return {
    hospitals: [
      {
        id: "hosp-a",
        name: "Coimbatore Care Hospital",
        area: "RS Puram",
        city: "Coimbatore",
        state: "Tamil Nadu",
        address: null,
        phone: null,
        registration_no: "TN-CBE-A",
        is_demo: false,
        is_active: true,
      },
      {
        id: "hosp-b",
        name: "Peelamedu Medical Center",
        area: "Peelamedu",
        city: "Coimbatore",
        state: "Tamil Nadu",
        address: null,
        phone: null,
        registration_no: "TN-CBE-B",
        is_demo: false,
        is_active: true,
      },
      {
        id: "hosp-demo-no-admin",
        name: "Green Valley Clinic (Demo)",
        area: "Race Course",
        city: "Coimbatore",
        state: "Tamil Nadu",
        address: null,
        phone: null,
        registration_no: "DEMO-01",
        is_demo: true,
        is_active: true,
      },
    ],
    hospitalAdmins: [
      { user_id: "admin-a", hospital_id: "hosp-a" },
      { user_id: "admin-b", hospital_id: "hosp-b" },
    ],
    profiles: [
      { id: "super-1", role: "super_admin", hospital_id: null },
      { id: "admin-a", role: "hospital_admin", hospital_id: "hosp-a" },
      { id: "admin-b", role: "hospital_admin", hospital_id: "hosp-b" },
      { id: "doc-user-1", role: "patient", hospital_id: null },
      { id: "doc-user-2", role: "patient", hospital_id: null },
      { id: "doc-admin-self", role: "hospital_admin", hospital_id: "hosp-a" },
    ],
    doctors: [
      {
        id: "doc-self",
        user_id: "doc-admin-self",
        display_name: "Dr. Self Admin",
        specialty: "General Medicine",
        registration_no: "TNMC-9999",
        council: "TNMC",
        hospital_id: "hosp-a",
        status: "verified",
        is_demo: false,
      },
    ],
    memberships: [],
    nurses: [],
    grants: [
      {
        id: "grant-1",
        patient_id: "patient-1",
        grantee_user_id: "doc-user-1",
        status: "active",
      },
    ],
    notifications: [],
    auditActions: [],
  };
}

test("Phase 11 SQL migration enforces membership lifecycle, directory filtering, cross-hospital isolation, non-self approval, reason requirement, and admin-less fallback", () => {
  const migrationPath = path.resolve(
    process.cwd(),
    "supabase/migrations/20261216000013_phase11_doctor_hospital_memberships.sql"
  );
  const sql = fs.readFileSync(migrationPath, "utf8");

  assert.match(sql, /CREATE TYPE public\.doctor_hospital_status AS ENUM/);
  assert.match(sql, /DEFAULT 'active'/);
  assert.match(sql, /ALTER COLUMN status SET DEFAULT 'pending'/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS requested_at/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS message/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS decided_by/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS decided_at/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS rejection_reason/);

  // Directory view shows ONLY verified doctors with active membership and active hospital
  assert.match(sql, /CREATE OR REPLACE VIEW public\.verified_doctors_view/);
  assert.match(sql, /dh\.status = 'active'/);
  assert.match(sql, /h\.is_active = true/);
  assert.match(sql, /WHERE d\.status = 'verified'/);

  // Sign-up trigger creates pending membership and approval checks hospital_admins
  assert.match(sql, /trg_doctors_sync_pending_membership/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.approve_doctor_application/);
  assert.match(sql, /resulting_membership_status := 'pending'/);
  assert.match(sql, /resulting_membership_status := 'active'/);

  // Self-approval & cross-hospital checks + reason enforcement + notifications & audit logs
  assert.match(sql, /A doctor cannot approve or reject their own hospital request/);
  assert.match(sql, /is_hospital_admin_of\(caller_uid, mem_rec\.hospital_id\)/);
  assert.match(sql, /char_length\(clean_reason\) < 3/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.remove_hospital_doctor/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.remove_hospital_nurse/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.update_hospital_details/);
  assert.match(sql, /INSERT INTO public\.notifications/);
  assert.match(sql, /INSERT INTO public\.audit_logs/);
});

test("admin of hospital A cannot see or decide requests or doctors of hospital B", () => {
  const state = createTestState();

  const { doctor } = applyDoctorSignupWithHospital(state, {
    doctorId: "doc-1",
    userId: "doc-user-1",
    displayName: "Dr. Kavitha Rao",
    specialty: "Cardiology",
    registrationNo: "TNMC-1001",
    council: "TNMC",
    hospitalId: "hosp-b",
  });
  applySuperAdminDoctorApproval(state, "super-1", doctor.id);

  // Admin B sees the pending request for Hospital B; Admin A sees zero requests
  const adminBRequests = listHospitalDoctorRequestsForAdmin(state, "admin-b");
  const adminARequests = listHospitalDoctorRequestsForAdmin(state, "admin-a");
  assert.equal(adminBRequests.length, 1);
  assert.equal(adminARequests.length, 0);

  const reqBId = adminBRequests[0].id;

  // Admin A cannot approve, reject, or remove Hospital B's membership
  assert.throws(
    () => applyHospitalDoctorDecision(state, "admin-a", reqBId, "approved"),
    /own hospital/i
  );
  assert.throws(
    () =>
      applyHospitalDoctorDecision(
        state,
        "admin-a",
        reqBId,
        "rejected",
        "Not registered with our unit"
      ),
    /own hospital/i
  );
  assert.throws(
    () =>
      applyHospitalDoctorRemoval(
        state,
        "admin-a",
        reqBId,
        "Attempting cross-hospital removal"
      ),
    /own hospital/i
  );

  // Membership remains pending until Admin B decides
  assert.equal(state.memberships.find((m) => m.id === reqBId)?.status, "pending");
});

test("PENDING, REJECTED, and REMOVED doctors are excluded from directory while personal grants persist after removal", () => {
  const state = createTestState();

  const { doctor, membership } = applyDoctorSignupWithHospital(state, {
    doctorId: "doc-1",
    userId: "doc-user-1",
    displayName: "Dr. Meena Sundaram",
    specialty: "Pediatrics",
    registrationNo: "TNMC-2002",
    council: "TNMC",
    hospitalId: "hosp-a",
  });

  // Before super_admin approval: not in directory
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 0);

  // After super_admin approval at a hospital WITH an admin: membership stays PENDING, still not in directory
  const statusAfterSuperAdmin = applySuperAdminDoctorApproval(
    state,
    "super-1",
    doctor.id
  );
  assert.equal(statusAfterSuperAdmin, "pending");
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 0);

  // After Hospital A admin approves: doctor appears in directory
  applyHospitalDoctorDecision(state, "admin-a", membership.id, "approved");
  const activeDir = listDirectoryDoctorsWithActiveMembership(state);
  assert.equal(activeDir.length, 1);
  assert.equal(activeDir[0].doctor_id, "doc-1");
  assert.equal(activeDir[0].hospital_id, "hosp-a");

  // Doctor joins a second hospital (Hospital B) and gets rejected there -> still active at Hospital A only
  const reqB = applyDoctorHospitalRequest(
    state,
    "doc-user-1",
    "hosp-b",
    "Visiting consultant on Fridays"
  );
  assert.equal(reqB.status, "pending");
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 1);

  applyHospitalDoctorDecision(
    state,
    "admin-b",
    reqB.id,
    "rejected",
    "No Friday slot available"
  );
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 1);

  // Admin A removes doctor from Hospital A -> leaves directory immediately
  applyHospitalDoctorRemoval(
    state,
    "admin-a",
    membership.id,
    "Doctor moved to another clinic"
  );
  assert.equal(membership.status, "removed");
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 0);

  // Personal active access grant to patient-1 remains intact!
  assert.equal(
    doctorStillHasPersonalPatientGrant(state, "doc-user-1", "patient-1"),
    true
  );
  assert.equal(
    doctorStillHasPersonalPatientGrant(state, "doc-user-1", "patient-other"),
    false
  );
});

test("a doctor cannot approve or reject their own hospital request even if they hold hospital_admin", () => {
  const state = createTestState();

  const selfReq = applyDoctorHospitalRequest(
    state,
    "doc-admin-self",
    "hosp-a",
    "Adding myself"
  );
  assert.equal(selfReq.status, "pending");

  assert.throws(
    () =>
      applyHospitalDoctorDecision(
        state,
        "doc-admin-self",
        selfReq.id,
        "approved"
      ),
    /cannot approve or reject their own/i
  );

  assert.throws(
    () =>
      applyHospitalDoctorDecision(
        state,
        "doc-admin-self",
        selfReq.id,
        "rejected",
        "Self reject test"
      ),
    /cannot approve or reject their own/i
  );

  assert.equal(selfReq.status, "pending");
});

test("reject and remove actions require a valid reason and write notifications and audit logs", () => {
  const state = createTestState();

  const { doctor, membership } = applyDoctorSignupWithHospital(state, {
    doctorId: "doc-1",
    userId: "doc-user-1",
    displayName: "Dr. Arjun Verma",
    specialty: "Orthopedics",
    registrationNo: "TNMC-3003",
    council: "TNMC",
    hospitalId: "hosp-a",
  });
  applySuperAdminDoctorApproval(state, "super-1", doctor.id);

  assert.throws(
    () =>
      applyHospitalDoctorDecision(
        state,
        "admin-a",
        membership.id,
        "rejected",
        " "
      ),
    /reason is required/i
  );
  assert.equal(membership.status, "pending");

  applyHospitalDoctorDecision(state, "admin-a", membership.id, "approved");

  assert.throws(
    () => applyHospitalDoctorRemoval(state, "admin-a", membership.id, "  "),
    /reason is required/i
  );
  assert.equal(membership.status, "active");

  applyHospitalDoctorRemoval(
    state,
    "admin-a",
    membership.id,
    "Contract ended this month"
  );
  assert.equal(membership.status, "removed");
  assert.equal(membership.rejection_reason, "Contract ended this month");
  assert.ok(
    state.notifications.some(
      (n) =>
        n.user_id === "doc-user-1" && n.type === "doctor_hospital_removed"
    )
  );
  assert.ok(
    state.auditActions.some((a) => a.action === "hospital_doctor_removed")
  );
});

test("super_admin doctor approval falls back to ACTIVE for hospitals with no admin (demo hospitals) and stays PENDING when admin exists", () => {
  const state = createTestState();

  // 1. Hospital with no admin -> fallback to ACTIVE
  const signupDemo = applyDoctorSignupWithHospital(state, {
    doctorId: "doc-demo-hosp",
    userId: "doc-user-2",
    displayName: "Dr. Priya Natarajan",
    specialty: "Dermatology",
    registrationNo: "TNMC-4004",
    council: "TNMC",
    hospitalId: "hosp-demo-no-admin",
  });
  assert.equal(signupDemo.membership.status, "pending");

  const statusNoAdmin = applySuperAdminDoctorApproval(
    state,
    "super-1",
    signupDemo.doctor.id
  );
  assert.equal(statusNoAdmin, "active");
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 1);

  // 2. Hospital with >= 1 admin -> stays PENDING until hospital approves
  const signupReal = applyDoctorSignupWithHospital(state, {
    doctorId: "doc-real-hosp",
    userId: "doc-user-1",
    displayName: "Dr. Karthik Raja",
    specialty: "Neurology",
    registrationNo: "TNMC-5005",
    council: "TNMC",
    hospitalId: "hosp-a",
  });
  assert.equal(signupReal.membership.status, "pending");

  const statusWithAdmin = applySuperAdminDoctorApproval(
    state,
    "super-1",
    signupReal.doctor.id
  );
  assert.equal(statusWithAdmin, "pending");
  assert.equal(listDirectoryDoctorsWithActiveMembership(state).length, 1);
});
