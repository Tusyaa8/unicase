export type UserRole =
  | "patient"
  | "guardian"
  | "doctor"
  | "nurse"
  | "hospital_admin"
  | "super_admin";

export type DoctorStatus = "pending" | "verified" | "suspended" | "rejected";
export type NurseStatus = "pending" | "verified" | "suspended" | "rejected" | "removed";
export type DoctorHospitalStatus = "pending" | "active" | "rejected" | "removed";
export type HospitalApplicationStatus = "pending" | "approved" | "rejected";
export type LinkStatus = "pending" | "approved" | "revoked";
export type ConsentStatus =
  | "pending"
  | "approved"
  | "denied"
  | "revoked"
  | "expired";
export type AccessRequestStatus = "pending" | "approved" | "denied" | "expired";
export type TransferRequestStatus = "pending" | "approved" | "denied" | "expired";
export type AccessGrantStatus = "active" | "revoked";
export type ConsentScope = "full_records" | "summary_only";

export type FileCategory =
  | "prescription"
  | "lab_report"
  | "scan_xray"
  | "discharge_summary"
  | "vaccination"
  | "surgery_record"
  | "allergy_record"
  | "insurance"
  | "other";

export type ShareScopeCategory =
  | FileCategory
  | "family_history"
  | "vitals"
  | "allergies"
  | "conditions"
  | "medicines"
  | "surgeries"
  | "vaccinations"
  | "visits"
  | "clinical_notes";

export interface GrantScope {
  mode: "all" | "categories";
  categories: ShareScopeCategory[];
  nurse_limited?: boolean;
}

export interface ProfileRow {
  id: string;
  role: UserRole;
  hospital_id: string | null;
  full_name: string;
  phone: string | null;
  language: "en" | "ta";
  created_at: string;
  updated_at: string;
}

export interface HospitalRow {
  id: string;
  name: string;
  city: string;
  state: string;
  area?: string | null;
  address: string | null;
  phone: string | null;
  registration_no: string | null;
  is_demo: boolean;
  is_active?: boolean;
}

export interface DoctorRow {
  id: string;
  user_id: string | null;
  display_name: string;
  registration_no: string;
  council: string;
  specialty: string;
  hospital_id: string | null;
  official_email: string | null;
  phone: string | null;
  id_document_path: string | null;
  certificate_path: string | null;
  rejection_reason: string | null;
  status: DoctorStatus;
  verified_by: string | null;
  verified_at: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  hospitals?: {
    name: string;
    city: string;
  } | null;
}

export interface NurseRow {
  id: string;
  user_id: string;
  hospital_id: string;
  status: NurseStatus;
  full_name: string;
  registration_no: string | null;
  official_email: string | null;
  phone: string | null;
  id_document_path: string | null;
  certificate_path: string | null;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  hospitals?: {
    name: string;
    city: string;
  } | null;
}

export interface VerifiedDoctorViewRow {
  doctor_id: string;
  display_name: string;
  specialty: string;
  is_demo: boolean;
  hospital_id: string | null;
  hospital_name: string | null;
  hospital_area?: string | null;
  hospital_city: string | null;
  hospital_state: string | null;
  doctor_user_id: string | null;
}

export interface PatientRow {
  id: string;
  universal_id: string;
  owner_user_id: string;
  guardian_user_id: string | null;
  full_name: string;
  dob: string;
  birth_time?: string | null;
  phone?: string | null;
  gender: string | null;
  blood_group: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  address: string | null;
  primary_hospital_id: string | null;
  primary_doctor_id: string | null;
  is_minor: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hospitals?: {
    name: string;
    city: string;
  } | null;
  doctors?: {
    display_name: string;
    specialty: string;
  } | null;
}

export interface MedicalFileRow {
  id: string;
  patient_id: string;
  uploaded_by: string;
  uploaded_by_role: UserRole;
  category: FileCategory;
  title: string;
  report_date: string | null;
  hospital_id: string | null;
  doctor_name: string | null;
  tags: string[];
  notes: string | null;
  file_path: string;
  mime_type: string;
  size_bytes: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hospitals?: {
    name: string;
    city: string;
  } | null;
}

export interface FamilyHistoryRow {
  id: string;
  patient_id: string;
  relation: string;
  condition: string;
  onset_age: number | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface VitalRow {
  id: string;
  patient_id: string;
  date: string;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  pulse: number | null;
  temperature: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PatientConsentRow {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  nurse_id: string | null;
  hospital_id: string | null;
  requested_by: string;
  approved_by: string | null;
  status: ConsentStatus;
  scope: ConsentScope;
  reason: string | null;
  expires_at: string | null;
  responded_at: string | null;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
  hospitals?: {
    name: string;
    city: string;
  } | null;
}

export interface AccessRequestRow {
  id: string;
  patient_id: string;
  requester_user_id: string;
  requester_role: "doctor" | "nurse";
  hospital_id: string | null;
  requester_name: string | null;
  hospital_name: string | null;
  reason: string | null;
  scope_requested: GrantScope;
  status: AccessRequestStatus;
  expires_at: string;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AccessGrantRow {
  id: string;
  patient_id: string;
  grantee_user_id: string;
  grantee_role: "doctor" | "nurse";
  hospital_id: string | null;
  grantee_name: string | null;
  hospital_name: string | null;
  scope: GrantScope;
  starts_at: string;
  expires_at: string | null;
  status: AccessGrantStatus;
  granted_by: string;
  granted_via_emergency_helper?: boolean;
  revoked_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PatientLookupResult {
  patient_id: string;
  universal_id: string;
  full_name: string;
}

export interface FindForRequestResult {
  card_exists: boolean;
  patient_id: string | null;
  universal_id: string | null;
  rate_limited: boolean;
}

export type MyPatientAccessStatus = "waiting" | "shared" | "expired";

export interface MyPatientListItem {
  patient_id: string;
  full_name: string;
  age_years: number | null;
  universal_id: string;
  access_status: MyPatientAccessStatus;
  shared_until: string | null;
  has_active_grant: boolean;
  is_primary_doctor: boolean;
  has_pending_request: boolean;
  pending_request_created_at: string | null;
  pending_request_reason: string | null;
}

export type AllergySeverity = "mild" | "moderate" | "severe";
export type ConditionStatus = "active" | "controlled" | "resolved";

export interface AllergyRow {
  id: string;
  patient_id: string;
  allergen: string;
  reaction: string | null;
  severity: AllergySeverity;
  noted_by: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ConditionRow {
  id: string;
  patient_id: string;
  name: string;
  status: ConditionStatus;
  diagnosed_date: string | null;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface VisitRow {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  author_user_id: string;
  doctor_name: string | null;
  hospital_id: string | null;
  hospital_name: string | null;
  condition_id: string | null;
  visit_date: string;
  complaint: string;
  diagnosis: string | null;
  treatment: string | null;
  follow_up_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface MedicineRow {
  id: string;
  patient_id: string;
  condition_id: string | null;
  visit_id: string | null;
  name: string;
  dosage: string | null;
  frequency: string | null;
  started_date: string | null;
  ended_date: string | null;
  prescribed_by_name: string | null;
  is_current: boolean;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SurgeryRow {
  id: string;
  patient_id: string;
  procedure_name: string;
  surgery_date: string | null;
  hospital_name: string | null;
  surgeon_name: string | null;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface VaccinationRow {
  id: string;
  patient_id: string;
  vaccine_name: string;
  dose_label: string | null;
  given_date: string | null;
  hospital_name: string | null;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClinicalNoteRow {
  id: string;
  patient_id: string;
  author_id: string;
  author_role: UserRole;
  author_name: string;
  visit_id: string | null;
  condition_id: string | null;
  body: string;
  parent_note_id: string | null;
  root_note_id: string | null;
  version: number;
  is_latest: boolean;
  created_at: string;
  updated_at: string;
}

export interface TimelineItemRow {
  item_id: string;
  item_type: "visit" | "prescription" | "treatment" | "test" | "file" | "note";
  event_date: string;
  title: string;
  subtitle: string | null;
  actor_name: string | null;
  hospital_name: string | null;
  condition_id: string | null;
  file_id: string | null;
  file_path: string | null;
  created_at: string;
}

export interface PatientAuditFeedRow {
  id: string;
  user_id: string | null;
  action: string;
  actor_name: string;
  actor_role: string;
  hospital_name: string | null;
  details: Record<string, unknown>;
  ip: string | null;
  created_at: string;
}

export interface DoctorTransferItem {
  id: string;
  patient_id: string;
  universal_id: string;
  patient_name: string | null;
  direction: "outgoing" | "incoming";
  requesting_doctor_id: string;
  requesting_doctor_name: string | null;
  to_hospital_id: string | null;
  to_hospital_name: string | null;
  from_hospital_id: string | null;
  from_hospital_name: string | null;
  from_doctor_id: string | null;
  from_doctor_name: string | null;
  reason: string;
  status: TransferRequestStatus;
  has_summary: boolean;
  summary_text: string | null;
  summary_added_at: string | null;
  approved_via_emergency_helper: boolean;
  expires_at: string;
  responded_at: string | null;
  created_at: string;
}

export interface PatientTransferItem {
  id: string;
  patient_id: string;
  requesting_doctor_id: string;
  requesting_doctor_name: string | null;
  to_hospital_id: string | null;
  to_hospital_name: string | null;
  from_hospital_id: string | null;
  from_hospital_name: string | null;
  from_doctor_id: string | null;
  from_doctor_name: string | null;
  reason: string;
  status: TransferRequestStatus;
  has_summary: boolean;
  summary_text: string | null;
  summary_added_at: string | null;
  approved_via_emergency_helper: boolean;
  expires_at: string;
  responded_at: string | null;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  patient_id: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  metadata: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmergencyHelperRow {
  id: string;
  patient_id: string;
  helper_user_id: string;
  helper_name: string;
  helper_email: string | null;
  relation: string;
  is_enabled: boolean;
  opted_in_by: string;
  opted_in_at: string | null;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmergencyHelperCandidate {
  user_id: string;
  full_name: string;
  role: UserRole;
}

export type PrescriptionStatus = "active" | "disabled" | "expired";

export interface PrescriptionItemInput {
  medicine: string;
  strength?: string;
  dose?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
}

export interface PrescriptionItemRow {
  id: string;
  prescription_id: string;
  medicine: string;
  strength: string | null;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
  instructions: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PrescriptionRow {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  doctor_user_id: string;
  hospital_id: string | null;
  token: string;
  status: PrescriptionStatus;
  diagnosis: string | null;
  notes: string | null;
  doctor_name: string;
  doctor_registration_no: string;
  hospital_name: string | null;
  hospital_city: string | null;
  issued_at: string;
  expires_at: string | null;
  disabled_by: string | null;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
  prescription_items?: PrescriptionItemRow[];
}

export interface PublicPrescriptionItem {
  id: string;
  medicine: string;
  strength: string | null;
  dose: string | null;
  frequency: string | null;
  duration: string | null;
  instructions: string | null;
}

export interface PublicPrescriptionResult {
  found: boolean;
  rate_limited: boolean;
  reason?: "ok" | "not_found" | "disabled" | "expired" | "rate_limited";
  hospital_name?: string | null;
  hospital_city?: string | null;
  doctor_name?: string;
  doctor_registration_no?: string;
  issued_at?: string;
  expires_at?: string | null;
  diagnosis?: string | null;
  notes?: string | null;
  patient_first_name?: string;
  patient_age_years?: number | null;
  items?: PublicPrescriptionItem[];
}

export interface HospitalAdminRow {
  id: string;
  user_id: string;
  hospital_id: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface HospitalApplicationRow {
  id: string;
  applicant_user_id: string;
  hospital_id: string | null;
  new_hospital_name: string | null;
  city: string;
  registration_no: string;
  contact_person: string;
  contact_phone: string;
  contact_email: string;
  document_path: string;
  status: HospitalApplicationStatus;
  rejection_reason: string | null;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
  hospitals?: {
    name: string;
    city: string;
    area?: string | null;
    state?: string | null;
  } | null;
  profiles?: {
    full_name: string;
    phone: string | null;
    role: UserRole;
  } | null;
}

export interface DoctorHospitalMembershipRow {
  id: string;
  doctor_id: string;
  hospital_id: string;
  status: DoctorHospitalStatus;
  requested_at: string;
  message: string | null;
  decided_by: string | null;
  decided_at: string | null;
  rejection_reason: string | null;
  hospital_name: string;
  hospital_area?: string | null;
  hospital_city: string;
  hospital_state: string;
}

export interface HospitalDoctorItem {
  id: string;
  doctor_id: string;
  hospital_id: string;
  status: DoctorHospitalStatus;
  requested_at: string;
  message?: string | null;
  decided_at: string | null;
  rejection_reason?: string | null;
  doctor_name: string;
  specialty: string;
  registration_no: string;
  council: string;
  doctor_status?: DoctorStatus;
  doctor_user_id: string | null;
}

export interface HospitalNurseItem {
  id: string;
  user_id: string;
  hospital_id: string;
  status: NurseStatus;
  full_name: string;
  registration_no: string | null;
  official_email: string | null;
  phone: string | null;
  id_document_path?: string | null;
  certificate_path?: string | null;
  verified_at?: string | null;
  created_at: string;
}

export interface HospitalAdminDashboardData {
  hospital: HospitalRow;
  waiting_doctor_requests: number;
  waiting_nurse_requests: number;
  active_doctors_count: number;
  active_nurses_count: number;
}


