import { supabase } from "./supabase";
import type {
  HospitalApplicationRow,
  HospitalRow,
  UserRole,
} from "../types/database";

export interface HospitalApplicationInput {
  mode: "existing" | "new";
  hospitalId: string | null;
  newHospitalName: string;
  city: string;
  registrationNo: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  documentPath: string;
}

export interface DeciderActor {
  userId: string;
  role: UserRole;
}

export type DecisionCheckResult =
  | { ok: true }
  | {
      ok: false;
      code:
        | "not_super_admin"
        | "self_decision_forbidden"
        | "already_decided"
        | "reason_required"
        | "already_admin_of_hospital";
      message: string;
    };

export function canDecideHospitalApplication(
  actor: DeciderActor,
  application: Pick<HospitalApplicationRow, "applicant_user_id" | "status">,
  decision: "approved" | "rejected",
  reason?: string,
  existingAdminHospitalIds: string[] = []
): DecisionCheckResult {
  if (actor.role !== "super_admin") {
    return {
      ok: false,
      code: "not_super_admin",
      message: "Only a super_admin can decide hospital applications.",
    };
  }

  if (application.applicant_user_id === actor.userId) {
    return {
      ok: false,
      code: "self_decision_forbidden",
      message: "An applicant cannot approve or reject their own hospital application.",
    };
  }

  if (application.status !== "pending") {
    return {
      ok: false,
      code: "already_decided",
      message: "This hospital application has already been decided.",
    };
  }

  if (decision === "rejected" && (reason ?? "").trim().length < 3) {
    return {
      ok: false,
      code: "reason_required",
      message: "A rejection reason is required.",
    };
  }

  if (decision === "approved" && existingAdminHospitalIds.length > 0) {
    return {
      ok: false,
      code: "already_admin_of_hospital",
      message: "This user already administers one hospital.",
    };
  }

  return { ok: true };
}

export interface InMemoryHospitalState {
  hospitals: HospitalRow[];
  hospitalAdmins: Array<{ user_id: string; hospital_id: string }>;
  profiles: Array<{ id: string; role: UserRole; hospital_id: string | null }>;
  applications: HospitalApplicationRow[];
  auditActions: string[];
  notifications: Array<{ user_id: string; type: string; body: string }>;
}

export function applyHospitalApplicationSubmission(
  state: InMemoryHospitalState,
  applicantUserId: string,
  input: HospitalApplicationInput
): {
  application: HospitalApplicationRow;
  applicantRoleAfterSubmit: UserRole;
} {
  const existingProfile = state.profiles.find((p) => p.id === applicantUserId);
  if (!existingProfile) {
    throw new Error("Applicant profile not found");
  }
  if (
    existingProfile.role === "hospital_admin" ||
    state.hospitalAdmins.some((a) => a.user_id === applicantUserId)
  ) {
    throw new Error("Your account already administers a hospital");
  }
  if (
    state.applications.some(
      (a) => a.applicant_user_id === applicantUserId && a.status === "pending"
    )
  ) {
    throw new Error("You already have a pending hospital application");
  }

  const now = new Date().toISOString();
  const app: HospitalApplicationRow = {
    id: `hosp-app-${state.applications.length + 1}`,
    applicant_user_id: applicantUserId,
    hospital_id: input.mode === "existing" ? input.hospitalId : null,
    new_hospital_name:
      input.mode === "new" ? input.newHospitalName.trim() : null,
    city: input.city.trim(),
    registration_no: input.registrationNo.trim(),
    contact_person: input.contactPerson.trim(),
    contact_phone: input.contactPhone.trim(),
    contact_email: input.contactEmail.trim(),
    document_path: input.documentPath.trim(),
    status: "pending",
    rejection_reason: null,
    decided_by: null,
    decided_at: null,
    created_at: now,
    updated_at: now,
  };

  state.applications.push(app);
  state.auditActions.push("hospital_application_submitted");

  return {
    application: app,
    applicantRoleAfterSubmit: existingProfile.role,
  };
}

export function applyHospitalApplicationDecision(
  state: InMemoryHospitalState,
  actor: DeciderActor,
  applicationId: string,
  decision: "approved" | "rejected",
  reason?: string
): HospitalApplicationRow {
  const app = state.applications.find((a) => a.id === applicationId);
  if (!app) {
    throw new Error("Hospital application not found");
  }

  const existingAdminHospIds = state.hospitalAdmins
    .filter((ha) => ha.user_id === app.applicant_user_id)
    .map((ha) => ha.hospital_id);

  const guard = canDecideHospitalApplication(
    actor,
    app,
    decision,
    reason,
    existingAdminHospIds
  );
  if (!guard.ok) {
    throw new Error(guard.message);
  }

  const applicantProfile = state.profiles.find(
    (p) => p.id === app.applicant_user_id
  );
  if (!applicantProfile) {
    throw new Error("Applicant profile not found");
  }

  const now = new Date().toISOString();

  if (decision === "rejected") {
    const cleanReason = (reason ?? "").trim();
    app.status = "rejected";
    app.rejection_reason = cleanReason;
    app.decided_by = actor.userId;
    app.decided_at = now;
    app.updated_at = now;

    state.notifications.push({
      user_id: app.applicant_user_id,
      type: "hospital_application_rejected",
      body: cleanReason,
    });
    state.auditActions.push("hospital_application_rejected");
    return app;
  }

  let resolvedHospitalId = app.hospital_id;
  if (!resolvedHospitalId) {
    const createdHospital: HospitalRow = {
      id: `hosp-${state.hospitals.length + 1}`,
      name: (app.new_hospital_name ?? "").trim(),
      city: app.city.trim(),
      state: "Tamil Nadu",
      address: null,
      phone: null,
      registration_no: app.registration_no.trim(),
      is_demo: false,
      is_active: true,
    };
    state.hospitals.push(createdHospital);
    resolvedHospitalId = createdHospital.id;
  } else {
    const existingHospital = state.hospitals.find(
      (h) => h.id === resolvedHospitalId
    );
    if (existingHospital) {
      existingHospital.is_active = true;
    }
  }

  state.hospitalAdmins.push({
    user_id: app.applicant_user_id,
    hospital_id: resolvedHospitalId,
  });

  applicantProfile.role = "hospital_admin";
  applicantProfile.hospital_id = resolvedHospitalId;

  app.status = "approved";
  app.hospital_id = resolvedHospitalId;
  app.rejection_reason = null;
  app.decided_by = actor.userId;
  app.decided_at = now;
  app.updated_at = now;

  state.notifications.push({
    user_id: app.applicant_user_id,
    type: "hospital_application_approved",
    body: "Approved",
  });
  state.auditActions.push("hospital_application_approved");
  return app;
}

export async function submitHospitalApplicationRpc(
  input: HospitalApplicationInput
): Promise<string> {
  if (!supabase) {
    throw new Error("Supabase is not configured");
  }
  const { data, error } = await supabase.rpc("submit_hospital_application", {
    target_hospital_id: input.mode === "existing" ? input.hospitalId : null,
    input_new_hospital_name:
      input.mode === "new" ? input.newHospitalName.trim() : null,
    input_city: input.city.trim(),
    input_registration_no: input.registrationNo.trim(),
    input_contact_person: input.contactPerson.trim(),
    input_contact_phone: input.contactPhone.trim(),
    input_contact_email: input.contactEmail.trim(),
    input_document_path: input.documentPath.trim(),
  });
  if (error || !data) {
    throw new Error(error?.message || "Could not submit hospital application");
  }
  return String(data);
}

export async function fetchMyHospitalApplications(
  userId: string
): Promise<HospitalApplicationRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("hospital_applications")
    .select("*, hospitals:hospital_id(name, city, area, state)")
    .eq("applicant_user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data as HospitalApplicationRow[]) ?? [];
}

export async function fetchAllHospitalApplications(): Promise<
  HospitalApplicationRow[]
> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("hospital_applications")
    .select(
      "*, hospitals:hospital_id(name, city, area, state), profiles:applicant_user_id(full_name, phone, role)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data as HospitalApplicationRow[]) ?? [];
}

export async function approveHospitalApplicationRpc(
  applicationId: string
): Promise<string> {
  if (!supabase) {
    throw new Error("Supabase is not configured");
  }
  const { data, error } = await supabase.rpc("approve_hospital_application", {
    target_app_id: applicationId,
  });
  if (error) {
    throw new Error(error.message || "Could not approve hospital application");
  }
  return String(data);
}

export async function rejectHospitalApplicationRpc(
  applicationId: string,
  reason: string
): Promise<void> {
  if (!supabase) {
    throw new Error("Supabase is not configured");
  }
  const { error } = await supabase.rpc("reject_hospital_application", {
    target_app_id: applicationId,
    reason: reason.trim(),
  });
  if (error) {
    throw new Error(error.message || "Could not reject hospital application");
  }
}
