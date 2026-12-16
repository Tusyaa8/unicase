import { supabase } from "@/src/lib/supabase";
import type {
  DoctorHospitalMembershipRow,
  DoctorHospitalStatus,
  DoctorRow,
  HospitalAdminDashboardData,
  HospitalDoctorItem,
  HospitalNurseItem,
  HospitalRow,
  UserRole,
} from "@/src/types/database";

// ============================================================================
// Pure Domain Helpers & Testable State Machine
// ============================================================================

export interface MembershipStateDoctor {
  id: string;
  user_id: string | null;
  display_name: string;
  specialty: string;
  registration_no: string;
  council: string;
  hospital_id: string | null;
  status: "pending" | "verified" | "rejected" | "suspended";
  is_demo: boolean;
}

export interface MembershipStateRow {
  id: string;
  doctor_id: string;
  hospital_id: string;
  status: DoctorHospitalStatus;
  requested_at: string;
  message: string | null;
  decided_by: string | null;
  decided_at: string | null;
  rejection_reason: string | null;
}

export interface MembershipStateNurse {
  id: string;
  user_id: string;
  hospital_id: string;
  full_name: string;
  registration_no: string | null;
  status: "pending" | "verified" | "rejected" | "suspended" | "removed";
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
}

export interface MembershipStateGrant {
  id: string;
  patient_id: string;
  grantee_user_id: string;
  status: "active" | "revoked";
}

export interface InMemoryHospitalMembershipState {
  hospitals: HospitalRow[];
  hospitalAdmins: Array<{ user_id: string; hospital_id: string }>;
  profiles: Array<{ id: string; role: UserRole; hospital_id: string | null }>;
  doctors: MembershipStateDoctor[];
  memberships: MembershipStateRow[];
  nurses: MembershipStateNurse[];
  grants: MembershipStateGrant[];
  notifications: Array<{ user_id: string; type: string; body: string }>;
  auditActions: Array<{ action: string; hospital_id?: string | null; reason?: string }>;
}

export function canAdminManageHospital(
  state: InMemoryHospitalMembershipState,
  actorUserId: string,
  hospitalId: string
): boolean {
  const actorProfile = state.profiles.find((p) => p.id === actorUserId);
  if (!actorProfile || actorProfile.role !== "hospital_admin") {
    return false;
  }
  return (
    actorProfile.hospital_id === hospitalId ||
    state.hospitalAdmins.some(
      (ha) => ha.user_id === actorUserId && ha.hospital_id === hospitalId
    )
  );
}

export function hospitalHasAnyAdmin(
  state: InMemoryHospitalMembershipState,
  hospitalId: string
): boolean {
  return (
    state.hospitalAdmins.some((ha) => ha.hospital_id === hospitalId) ||
    state.profiles.some(
      (p) => p.role === "hospital_admin" && p.hospital_id === hospitalId
    )
  );
}

export function applyDoctorSignupWithHospital(
  state: InMemoryHospitalMembershipState,
  input: {
    doctorId: string;
    userId: string;
    displayName: string;
    specialty: string;
    registrationNo: string;
    council: string;
    hospitalId: string;
  }
): { doctor: MembershipStateDoctor; membership: MembershipStateRow } {
  const doctor: MembershipStateDoctor = {
    id: input.doctorId,
    user_id: input.userId,
    display_name: input.displayName,
    specialty: input.specialty,
    registration_no: input.registrationNo,
    council: input.council,
    hospital_id: input.hospitalId,
    status: "pending",
    is_demo: false,
  };
  state.doctors.push(doctor);

  const membership: MembershipStateRow = {
    id: `dh-${state.memberships.length + 1}`,
    doctor_id: doctor.id,
    hospital_id: input.hospitalId,
    status: "pending",
    requested_at: new Date().toISOString(),
    message: null,
    decided_by: null,
    decided_at: null,
    rejection_reason: null,
  };
  state.memberships.push(membership);
  return { doctor, membership };
}

export function applySuperAdminDoctorApproval(
  state: InMemoryHospitalMembershipState,
  superAdminUserId: string,
  doctorId: string
): DoctorHospitalStatus | null {
  const actor = state.profiles.find((p) => p.id === superAdminUserId);
  if (!actor || actor.role !== "super_admin") {
    throw new Error("Only a super_admin can approve doctor applications");
  }

  const doctor = state.doctors.find((d) => d.id === doctorId);
  if (!doctor) throw new Error("Doctor application not found");

  doctor.status = "verified";

  if (doctor.user_id) {
    const profile = state.profiles.find((p) => p.id === doctor.user_id);
    if (profile) {
      profile.role = "doctor";
    }
  }

  if (!doctor.hospital_id) {
    return null;
  }

  const hasAdmin = hospitalHasAnyAdmin(state, doctor.hospital_id);
  const nextStatus: DoctorHospitalStatus = hasAdmin ? "pending" : "active";

  let membership = state.memberships.find(
    (m) => m.doctor_id === doctor.id && m.hospital_id === doctor.hospital_id
  );
  if (!membership) {
    membership = {
      id: `dh-${state.memberships.length + 1}`,
      doctor_id: doctor.id,
      hospital_id: doctor.hospital_id,
      status: nextStatus,
      requested_at: new Date().toISOString(),
      message: null,
      decided_by: nextStatus === "active" ? superAdminUserId : null,
      decided_at: nextStatus === "active" ? new Date().toISOString() : null,
      rejection_reason: null,
    };
    state.memberships.push(membership);
  } else if (membership.status !== "active") {
    membership.status = nextStatus;
    membership.decided_by = nextStatus === "active" ? superAdminUserId : null;
    membership.decided_at =
      nextStatus === "active" ? new Date().toISOString() : null;
    membership.rejection_reason = null;
  }

  if (nextStatus === "active" && doctor.user_id) {
    const profile = state.profiles.find((p) => p.id === doctor.user_id);
    if (profile) {
      profile.hospital_id = doctor.hospital_id;
    }
  }

  state.auditActions.push({
    action: "doctor_approved",
    hospital_id: doctor.hospital_id,
  });

  return membership.status;
}

export function applyDoctorHospitalRequest(
  state: InMemoryHospitalMembershipState,
  doctorUserId: string,
  hospitalId: string,
  message?: string | null
): MembershipStateRow {
  const doctor = state.doctors.find((d) => d.user_id === doctorUserId);
  if (!doctor || doctor.status !== "verified") {
    throw new Error("Only verified doctors can request to join a hospital");
  }

  const hospital = state.hospitals.find(
    (h) => h.id === hospitalId && h.is_active !== false
  );
  if (!hospital) {
    throw new Error("Active hospital not found");
  }

  const existing = state.memberships.find(
    (m) => m.doctor_id === doctor.id && m.hospital_id === hospitalId
  );
  if (existing && (existing.status === "pending" || existing.status === "active")) {
    throw new Error("You already have an open or active membership at this hospital");
  }

  const nextStatus: DoctorHospitalStatus = hospitalHasAnyAdmin(state, hospitalId)
    ? "pending"
    : "active";

  const cleanMsg = message?.trim() || null;

  if (existing) {
    existing.status = nextStatus;
    existing.requested_at = new Date().toISOString();
    existing.message = cleanMsg;
    existing.decided_by = nextStatus === "active" ? doctorUserId : null;
    existing.decided_at =
      nextStatus === "active" ? new Date().toISOString() : null;
    existing.rejection_reason = null;
    return existing;
  }

  const row: MembershipStateRow = {
    id: `dh-${state.memberships.length + 1}`,
    doctor_id: doctor.id,
    hospital_id: hospitalId,
    status: nextStatus,
    requested_at: new Date().toISOString(),
    message: cleanMsg,
    decided_by: nextStatus === "active" ? doctorUserId : null,
    decided_at: nextStatus === "active" ? new Date().toISOString() : null,
    rejection_reason: null,
  };
  state.memberships.push(row);
  state.auditActions.push({
    action: "doctor_hospital_requested",
    hospital_id: hospitalId,
  });
  return row;
}

export function listHospitalDoctorRequestsForAdmin(
  state: InMemoryHospitalMembershipState,
  adminUserId: string
): MembershipStateRow[] {
  const actor = state.profiles.find((p) => p.id === adminUserId);
  if (!actor || actor.role !== "hospital_admin") {
    throw new Error("Only a Hospital Admin can view hospital doctor requests");
  }
  const hospitalId =
    state.hospitalAdmins.find((ha) => ha.user_id === adminUserId)?.hospital_id ??
    actor.hospital_id;
  if (!hospitalId) {
    throw new Error("No hospital linked to this Hospital Admin");
  }
  return state.memberships.filter((m) => {
    if (m.hospital_id !== hospitalId || m.status !== "pending") return false;
    const doc = state.doctors.find((d) => d.id === m.doctor_id);
    return doc?.status === "verified";
  });
}

export function applyHospitalDoctorDecision(
  state: InMemoryHospitalMembershipState,
  adminUserId: string,
  membershipId: string,
  decision: "approved" | "rejected",
  reason?: string
): MembershipStateRow {
  const membership = state.memberships.find((m) => m.id === membershipId);
  if (!membership) throw new Error("Doctor join request not found");

  if (!canAdminManageHospital(state, adminUserId, membership.hospital_id)) {
    throw new Error("You can only manage doctor requests for your own hospital");
  }

  const doctor = state.doctors.find((d) => d.id === membership.doctor_id);
  if (!doctor || doctor.status !== "verified") {
    throw new Error("Doctor credentials must be verified first");
  }

  if (doctor.user_id && doctor.user_id === adminUserId) {
    throw new Error("A doctor cannot approve or reject their own hospital request");
  }

  if (decision === "rejected") {
    const clean = (reason ?? "").trim();
    if (clean.length < 3) {
      throw new Error("A rejection reason is required");
    }
    membership.status = "rejected";
    membership.decided_by = adminUserId;
    membership.decided_at = new Date().toISOString();
    membership.rejection_reason = clean;
    if (doctor.user_id) {
      state.notifications.push({
        user_id: doctor.user_id,
        type: "doctor_hospital_rejected",
        body: clean,
      });
    }
    state.auditActions.push({
      action: "hospital_doctor_rejected",
      hospital_id: membership.hospital_id,
      reason: clean,
    });
    return membership;
  }

  membership.status = "active";
  membership.decided_by = adminUserId;
  membership.decided_at = new Date().toISOString();
  membership.rejection_reason = null;

  if (doctor.user_id) {
    const profile = state.profiles.find((p) => p.id === doctor.user_id);
    if (profile && !profile.hospital_id) {
      profile.hospital_id = membership.hospital_id;
    }
    state.notifications.push({
      user_id: doctor.user_id,
      type: "doctor_hospital_approved",
      body: "Approved",
    });
  }
  state.auditActions.push({
    action: "hospital_doctor_approved",
    hospital_id: membership.hospital_id,
  });
  return membership;
}

export function applyHospitalDoctorRemoval(
  state: InMemoryHospitalMembershipState,
  adminUserId: string,
  membershipId: string,
  reason: string
): MembershipStateRow {
  const clean = reason.trim();
  if (clean.length < 3) {
    throw new Error("A reason is required when removing a doctor");
  }
  const membership = state.memberships.find((m) => m.id === membershipId);
  if (!membership) throw new Error("Doctor membership not found");

  if (!canAdminManageHospital(state, adminUserId, membership.hospital_id)) {
    throw new Error("You can only manage doctors for your own hospital");
  }

  const doctor = state.doctors.find((d) => d.id === membership.doctor_id);

  membership.status = "removed";
  membership.decided_by = adminUserId;
  membership.decided_at = new Date().toISOString();
  membership.rejection_reason = clean;

  if (doctor?.user_id) {
    const profile = state.profiles.find((p) => p.id === doctor.user_id);
    if (profile && profile.hospital_id === membership.hospital_id) {
      const fallback = state.memberships.find(
        (m) => m.doctor_id === doctor.id && m.status === "active"
      );
      profile.hospital_id = fallback?.hospital_id ?? null;
    }
    state.notifications.push({
      user_id: doctor.user_id,
      type: "doctor_hospital_removed",
      body: clean,
    });
  }

  state.auditActions.push({
    action: "hospital_doctor_removed",
    hospital_id: membership.hospital_id,
    reason: clean,
  });
  return membership;
}

export function listDirectoryDoctorsWithActiveMembership(
  state: InMemoryHospitalMembershipState
): Array<{ doctor_id: string; hospital_id: string; display_name: string }> {
  const activeHospitalIds = new Set(
    state.hospitals.filter((h) => h.is_active !== false).map((h) => h.id)
  );
  const results: Array<{
    doctor_id: string;
    hospital_id: string;
    display_name: string;
  }> = [];

  for (const membership of state.memberships) {
    if (membership.status !== "active") continue;
    if (!activeHospitalIds.has(membership.hospital_id)) continue;
    const doctor = state.doctors.find(
      (d) => d.id === membership.doctor_id && d.status === "verified"
    );
    if (!doctor) continue;
    results.push({
      doctor_id: doctor.id,
      hospital_id: membership.hospital_id,
      display_name: doctor.display_name,
    });
  }
  return results;
}

export function doctorStillHasPersonalPatientGrant(
  state: InMemoryHospitalMembershipState,
  doctorUserId: string,
  patientId: string
): boolean {
  const doctor = state.doctors.find(
    (d) => d.user_id === doctorUserId && d.status === "verified"
  );
  if (!doctor) return false;
  return state.grants.some(
    (g) =>
      g.grantee_user_id === doctorUserId &&
      g.patient_id === patientId &&
      g.status === "active"
  );
}

// ============================================================================
// Supabase RPC Client Wrappers
// ============================================================================

export async function fetchDoctorHospitalMemberships(): Promise<
  DoctorHospitalMembershipRow[]
> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_doctor_hospital_memberships");
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as DoctorHospitalMembershipRow[]) : [];
}

export async function fetchOwnDoctorRow(userId: string): Promise<DoctorRow | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("doctors")
    .select("*, hospitals:hospital_id(name, city)")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as DoctorRow | null) ?? null;
}

export async function requestDoctorHospitalMembershipRpc(
  hospitalId: string,
  message?: string | null
): Promise<string> {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.rpc(
    "request_doctor_hospital_membership",
    {
      target_hospital_id: hospitalId,
      input_message: message?.trim() || null,
    }
  );
  if (error) throw new Error(error.message);
  return String(data);
}

export async function leaveDoctorHospitalMembershipRpc(
  membershipId: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("leave_doctor_hospital_membership", {
    target_membership_id: membershipId,
  });
  if (error) throw new Error(error.message);
}

export async function fetchHospitalAdminDashboard(): Promise<HospitalAdminDashboardData> {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.rpc("get_hospital_admin_dashboard");
  if (error) throw new Error(error.message);
  return data as HospitalAdminDashboardData;
}

export async function fetchHospitalDoctorRequests(): Promise<
  HospitalDoctorItem[]
> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_hospital_doctor_requests");
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as HospitalDoctorItem[]) : [];
}

export async function approveHospitalDoctorRequestRpc(
  membershipId: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("approve_hospital_doctor_request", {
    target_membership_id: membershipId,
  });
  if (error) throw new Error(error.message);
}

export async function rejectHospitalDoctorRequestRpc(
  membershipId: string,
  reason: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("reject_hospital_doctor_request", {
    target_membership_id: membershipId,
    reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function fetchHospitalDoctors(): Promise<HospitalDoctorItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_hospital_doctors");
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as HospitalDoctorItem[]) : [];
}

export async function removeHospitalDoctorRpc(
  membershipId: string,
  reason: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("remove_hospital_doctor", {
    target_membership_id: membershipId,
    reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function fetchHospitalNurseRequests(): Promise<HospitalNurseItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_hospital_nurse_requests");
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as HospitalNurseItem[]) : [];
}

export async function fetchHospitalNurses(): Promise<HospitalNurseItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("get_hospital_nurses");
  if (error) throw new Error(error.message);
  return Array.isArray(data) ? (data as HospitalNurseItem[]) : [];
}

export async function approveHospitalNurseRequestRpc(
  nurseId: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("approve_nurse_application", {
    target_nurse_id: nurseId,
  });
  if (error) throw new Error(error.message);
}

export async function rejectHospitalNurseRequestRpc(
  nurseId: string,
  reason: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("reject_nurse_application", {
    target_nurse_id: nurseId,
    reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function removeHospitalNurseRpc(
  nurseId: string,
  reason: string
): Promise<void> {
  if (!supabase) throw new Error("Supabase not configured");
  const { error } = await supabase.rpc("remove_hospital_nurse", {
    target_nurse_id: nurseId,
    reason: reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function updateHospitalDetailsRpc(input: {
  name: string;
  area?: string | null;
  phone?: string | null;
  address?: string | null;
}): Promise<HospitalRow> {
  if (!supabase) throw new Error("Supabase not configured");
  const { data, error } = await supabase.rpc("update_hospital_details", {
    input_name: input.name.trim(),
    input_area: input.area?.trim() || null,
    input_phone: input.phone?.trim() || null,
    input_address: input.address?.trim() || null,
  });
  if (error) throw new Error(error.message);
  return data as HospitalRow;
}
