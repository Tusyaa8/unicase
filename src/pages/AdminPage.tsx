import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  FileText,
  Link2,
  LogIn,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { MfaGate } from "@/src/components/security/MfaGate";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type {
  HospitalRow,
  NurseRow,
  ProfileRow,
  UserRole,
  VerifiedDoctorViewRow,
} from "@/src/types/database";

const ALL_ROLES: UserRole[] = [
  "patient",
  "guardian",
  "doctor",
  "nurse",
  "hospital_admin",
  "super_admin",
];

interface DoctorHospitalLinkRow {
  id: string;
  doctor_id: string;
  hospital_id: string;
}

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

function logSupabaseError(
  context: string,
  error: { code?: string; message?: string; details?: string; hint?: string }
) {
  if (import.meta.env.DEV) {
    console.error(`[AdminPage] ${context}`, {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
  }
}

export function AdminPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();

  const isSuperAdmin = profile?.role === "super_admin";
  const isHospitalAdmin = profile?.role === "hospital_admin";

  const [pendingNurses, setPendingNurses] = useState<NurseRow[]>([]);
  const [verifiedDoctorsView, setVerifiedDoctorsView] = useState<
    VerifiedDoctorViewRow[]
  >([]);
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [profilesList, setProfilesList] = useState<ProfileRow[]>([]);
  const [links, setLinks] = useState<DoctorHospitalLinkRow[]>([]);

  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Nurse rejection reason UI + confirmation
  const [rejectingNurseId, setRejectingNurseId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFieldError, setRejectFieldError] = useState<string | null>(null);
  const [confirmRejectNurse, setConfirmRejectNurse] = useState<NurseRow | null>(null);

  // 60s credential preview modal
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Role assignment state (super_admin)
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<UserRole>("doctor");
  const [selectedHospitalId, setSelectedHospitalId] = useState("");

  // Link doctor -> hospital state
  const [linkDoctorId, setLinkDoctorId] = useState("");
  const [linkHospitalId, setLinkHospitalId] = useState("");

  const loadAdminData = useCallback(async () => {
    if (!supabase || !user || (!isSuperAdmin && !isHospitalAdmin)) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [hospitalsRes, viewRes, linksRes, nursesRes] = await Promise.all([
        supabase
          .from("hospitals")
          .select("id, name, city, state, address, phone, registration_no, is_demo")
          .order("name"),
        supabase
          .from("verified_doctors_view")
          .select(
            "doctor_id, display_name, specialty, is_demo, hospital_id, hospital_name, hospital_city, hospital_state, doctor_user_id"
          )
          .order("display_name"),
        supabase
          .from("doctor_hospitals")
          .select("id, doctor_id, hospital_id"),
        supabase
          .from("nurses")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("status", "pending")
          .order("created_at", { ascending: false }),
      ]);

      let loadFailed = false;
      if (hospitalsRes.error) {
        logSupabaseError("loadAdminData:hospitals", hospitalsRes.error);
        loadFailed = true;
      } else if (hospitalsRes.data) {
        setHospitals(hospitalsRes.data as HospitalRow[]);
      }

      if (viewRes.error) {
        logSupabaseError("loadAdminData:verified_doctors_view", viewRes.error);
        loadFailed = true;
      } else if (viewRes.data) {
        setVerifiedDoctorsView(viewRes.data as VerifiedDoctorViewRow[]);
      }

      if (linksRes.error) {
        logSupabaseError("loadAdminData:doctor_hospitals", linksRes.error);
        loadFailed = true;
      } else if (linksRes.data) {
        setLinks(linksRes.data as DoctorHospitalLinkRow[]);
      }

      if (nursesRes.error) {
        logSupabaseError("loadAdminData:nurses", nursesRes.error);
        loadFailed = true;
      } else if (nursesRes.data) {
        setPendingNurses((nursesRes.data as NurseRow[]) ?? []);
      }

      if (isHospitalAdmin && profile?.hospital_id) {
        setLinkHospitalId(profile.hospital_id);
      }

      if (isSuperAdmin) {
        const { data: profsData, error: profsError } = await supabase
          .from("profiles")
          .select("*")
          .order("full_name");

        if (profsError) {
          logSupabaseError("loadAdminData:profiles", profsError);
          loadFailed = true;
        } else if (profsData) {
          const profs = profsData as ProfileRow[];
          setProfilesList(profs);
          if (profs.length > 0 && !selectedUserId) {
            setSelectedUserId(profs[0].id);
            setSelectedRole(profs[0].role);
            setSelectedHospitalId(profs[0].hospital_id ?? "");
          }
        }
      }

      if (loadFailed) {
        setErrorMsg(t.admin.errorLoadData);
      }
    } finally {
      setLoading(false);
    }
  }, [
    user,
    isSuperAdmin,
    isHospitalAdmin,
    profile?.hospital_id,
    selectedUserId,
    t.admin.errorLoadData,
  ]);

  useEffect(() => {
    if (isConfigured && user && (isSuperAdmin || isHospitalAdmin)) {
      void loadAdminData();
    }
  }, [isConfigured, user, isSuperAdmin, isHospitalAdmin, loadAdminData]);

  const uniqueVerifiedDoctors = useMemo(() => {
    const map = new Map<string, VerifiedDoctorViewRow>();
    for (const row of verifiedDoctorsView) {
      if (!map.has(row.doctor_id)) {
        map.set(row.doctor_id, row);
      }
    }
    return Array.from(map.values());
  }, [verifiedDoctorsView]);

  const hospitalById = useMemo(() => {
    const map = new Map<string, HospitalRow>();
    for (const h of hospitals) {
      map.set(h.id, h);
    }
    return map;
  }, [hospitals]);

  const openCredentialPreview = async (label: string, path: string | null) => {
    if (!supabase || !path) return;
    setPreviewTitle(label);
    setPreviewUrl(null);
    setPreviewLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.storage
        .from("credentials")
        .createSignedUrl(path, 60);

      if (error || !data?.signedUrl) {
        setPreviewTitle(null);
        setErrorMsg(t.records.fileLoadError);
        return;
      }
      setPreviewUrl(data.signedUrl);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleApproveNurse = async (nurse: NurseRow) => {
    if (!supabase) return;
    setBusyId(nurse.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase.rpc("approve_nurse_application", {
        target_nurse_id: nurse.id,
      });

      if (error) {
        logSupabaseError("handleApproveNurse", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      showToast(`${nurse.full_name} — ${t.admin.approveButton}`, "success");
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

  const requestRejectNurse = (nurse: NurseRow) => {
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setRejectFieldError(t.admin.rejectReasonRequired);
      return;
    }
    setRejectFieldError(null);
    setConfirmRejectNurse(nurse);
  };

  const handleRejectNurseConfirmed = async () => {
    if (!supabase || !confirmRejectNurse) return;
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setConfirmRejectNurse(null);
      setRejectFieldError(t.admin.rejectReasonRequired);
      return;
    }
    const nurse = confirmRejectNurse;
    setBusyId(nurse.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase.rpc("reject_nurse_application", {
        target_nurse_id: nurse.id,
        reason: clean,
      });

      if (error) {
        logSupabaseError("handleRejectNurseConfirmed", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      setRejectingNurseId(null);
      setRejectReason("");
      setRejectFieldError(null);
      setConfirmRejectNurse(null);
      showToast(`${nurse.full_name} — ${t.admin.rejectButton}`, "info");
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveUserRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !isSuperAdmin || !selectedUserId) return;
    setBusyId("role-save");
    setErrorMsg(null);
    try {
      const targetHospital = selectedHospitalId || null;
      const { error } = await supabase
        .from("profiles")
        .update({
          role: selectedRole,
          hospital_id: targetHospital,
        })
        .eq("id", selectedUserId);

      if (error) {
        logSupabaseError("handleSaveUserRole", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      if (selectedRole === "nurse" && targetHospital) {
        await supabase.from("nurses").upsert(
          {
            user_id: selectedUserId,
            hospital_id: targetHospital,
            status: "verified",
          },
          { onConflict: "user_id" }
        );
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: "admin_updated_user_role",
        details: {
          target_user_id: selectedUserId,
          role: selectedRole,
          hospital_id: targetHospital,
        },
      });

      showToast(t.admin.roleUpdatedMessage, "success");
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

  const handleLinkDoctorHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !linkDoctorId) return;
    const targetHospitalId = isSuperAdmin
      ? linkHospitalId
      : profile?.hospital_id ?? "";
    if (!targetHospitalId) return;

    setBusyId("link-save");
    setErrorMsg(null);
    try {
      const { error } = await supabase.from("doctor_hospitals").upsert(
        {
          doctor_id: linkDoctorId,
          hospital_id: targetHospitalId,
        },
        { onConflict: "doctor_id,hospital_id" }
      );

      if (error) {
        logSupabaseError("handleLinkDoctorHospital", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: "doctor_linked_to_hospital",
        details: { doctor_id: linkDoctorId, hospital_id: targetHospitalId },
      });

      showToast(t.admin.linkedMessage, "success");
      setLinkDoctorId("");
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.admin.title}
        </h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loading) {
    return (
      <PageContainer>
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=hospital">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!isSuperAdmin && !isHospitalAdmin) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <BigButton asChild variant="outline">
              <Link to="/">
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const myHospital = profile?.hospital_id
    ? hospitalById.get(profile.hospital_id)
    : null;

  return (
    <MfaGate>
      <PageContainer className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 min-w-0">
          <div className="min-w-0 flex-1 space-y-2">
            <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
              {t.admin.title}
            </h1>
            <p className="text-[1rem] text-[#1B4838] break-words">
              {myHospital ? `${myHospital.name} (${myHospital.city}) — ` : ""}
              {t.admin.subtitle}
            </p>
          </div>

          {isSuperAdmin && (
            <div className="flex flex-wrap gap-3">
              <BigButton asChild variant="outline">
                <Link to="/admin/doctors">
                  <ShieldCheck aria-hidden="true" />
                  <span>{t.admin.doctorQueueLink}</span>
                </Link>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/admin/hospital-applications">
                  <Building2 aria-hidden="true" />
                  <span>{t.nav.hospitalApplications}</span>
                </Link>
              </BigButton>
            </div>
          )}
        </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {/* Pending Nurses Queue */}
      <section className="space-y-4 min-w-0">
        <h2 className="text-[1.35rem] sm:text-[1.5rem] font-bold text-[#0B2E22] break-words">
          {t.admin.pendingNursesTitle} ({pendingNurses.length})
        </h2>

        {pendingNurses.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-[1rem] text-[#1B4838]">
              {t.admin.pendingNursesEmpty}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {pendingNurses.map((nurse, index) => (
              <Card key={nurse.id} className="border-2 border-[#17724B]">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                      {nurse.full_name || nurse.user_id.slice(0, 8)}
                    </h3>
                    <p className="text-[1rem] text-[#1B4838] break-words">
                      {[
                        nurse.hospitals?.name,
                        nurse.registration_no,
                        nurse.official_email,
                        nurse.phone,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                    {nurse.id_document_path && (
                      <BigButton
                        type="button"
                        variant="outline"
                        onClick={() =>
                          void openCredentialPreview(
                            `${nurse.full_name} — ${t.admin.viewIdDoc}`,
                            nurse.id_document_path
                          )
                        }
                      >
                        <ExternalLink aria-hidden="true" />
                        <span>{t.admin.viewIdDoc}</span>
                      </BigButton>
                    )}
                    {nurse.certificate_path && (
                      <BigButton
                        type="button"
                        variant="outline"
                        onClick={() =>
                          void openCredentialPreview(
                            `${nurse.full_name} — ${t.admin.viewCertificate}`,
                            nurse.certificate_path
                          )
                        }
                      >
                        <FileText aria-hidden="true" />
                        <span>{t.admin.viewCertificate}</span>
                      </BigButton>
                    )}
                  </div>

                  {rejectingNurseId === nurse.id ? (
                    <div className="rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 sm:p-5 space-y-4">
                      <FormField
                        id={`reject-nurse-${nurse.id}`}
                        label={t.admin.rejectReasonLabel}
                        required
                        error={rejectFieldError}
                      >
                        <Input
                          id={`reject-nurse-${nurse.id}`}
                          value={rejectReason}
                          onChange={(e) => {
                            setRejectReason(e.target.value);
                            setRejectFieldError(null);
                          }}
                          placeholder={t.admin.rejectReasonPlaceholder}
                        />
                      </FormField>
                      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                        <BigButton
                          type="button"
                          variant="coral"
                          disabled={busyId === nurse.id}
                          onClick={() => requestRejectNurse(nurse)}
                        >
                          <XCircle aria-hidden="true" />
                          <span>{t.admin.rejectButton}</span>
                        </BigButton>
                        <BigButton
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setRejectingNurseId(null);
                            setRejectReason("");
                            setRejectFieldError(null);
                          }}
                        >
                          <X aria-hidden="true" />
                          <span>{t.common.cancel}</span>
                        </BigButton>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                      <BigButton
                        type="button"
                        variant={index === 0 ? "default" : "outline"}
                        disabled={busyId === nurse.id}
                        onClick={() => void handleApproveNurse(nurse)}
                      >
                        <ShieldCheck aria-hidden="true" />
                        <span>{t.admin.approveButton}</span>
                      </BigButton>
                      <BigButton
                        type="button"
                        variant="outline"
                        disabled={busyId === nurse.id}
                        onClick={() => {
                          setRejectingNurseId(nurse.id);
                          setRejectReason("");
                          setRejectFieldError(null);
                        }}
                      >
                        <XCircle aria-hidden="true" />
                        <span>{t.admin.rejectButton}</span>
                      </BigButton>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Super Admin: Assign Role & Hospital (One-column form) */}
      {isSuperAdmin && (
        <InfoCard
          title={t.admin.rolesSectionTitle}
          description={t.admin.rolesHelp}
          icon={<Users className="size-6 text-[#17724B]" aria-hidden="true" />}
        >
          <form onSubmit={handleSaveUserRole} className="space-y-5">
            <FormField id="admin-user-select" label={t.register.yourNameLabel}>
              <select
                id="admin-user-select"
                value={selectedUserId}
                onChange={(e) => {
                  const uid = e.target.value;
                  setSelectedUserId(uid);
                  const match = profilesList.find((p) => p.id === uid);
                  if (match) {
                    setSelectedRole(match.role);
                    setSelectedHospitalId(match.hospital_id ?? "");
                  }
                }}
                className={selectClasses}
              >
                {profilesList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name || p.id.slice(0, 8)} ({p.role})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="admin-role-select" label={t.admin.roleLabel}>
              <select
                id="admin-role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as UserRole)}
                className={selectClasses}
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="admin-hospital-select" label={t.admin.hospitalLabel}>
              <select
                id="admin-hospital-select"
                value={selectedHospitalId}
                onChange={(e) => setSelectedHospitalId(e.target.value)}
                className={selectClasses}
              >
                <option value="">{t.admin.noHospital}</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </FormField>

            <BigButton
              type="submit"
              variant={pendingNurses.length === 0 ? "default" : "outline"}
              disabled={!selectedUserId || busyId === "role-save"}
            >
              <UserCheck aria-hidden="true" />
              <span>{t.admin.saveRoleButton}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {/* Link Verified Doctor to Hospital (One-column form) */}
      <InfoCard
        title={t.admin.linkDoctorTitle}
        icon={<Link2 className="size-6 text-[#17724B]" aria-hidden="true" />}
      >
        <div className="space-y-6">
          <form onSubmit={handleLinkDoctorHospital} className="space-y-5">
            <FormField id="admin-link-doctor" label={t.admin.selectDoctorLabel}>
              <select
                id="admin-link-doctor"
                value={linkDoctorId}
                onChange={(e) => setLinkDoctorId(e.target.value)}
                className={selectClasses}
              >
                <option value="">{t.share.selectDoctorPlaceholder}</option>
                {uniqueVerifiedDoctors.map((doc) => (
                  <option key={doc.doctor_id} value={doc.doctor_id}>
                    {doc.display_name} — {doc.specialty}
                  </option>
                ))}
              </select>
            </FormField>

            {isSuperAdmin && (
              <FormField id="admin-link-hospital" label={t.admin.hospitalLabel}>
                <select
                  id="admin-link-hospital"
                  value={linkHospitalId}
                  onChange={(e) => setLinkHospitalId(e.target.value)}
                  className={selectClasses}
                >
                  <option value="">{t.admin.noHospital}</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </FormField>
            )}

            <BigButton
              type="submit"
              variant={!isSuperAdmin && pendingNurses.length === 0 ? "default" : "outline"}
              disabled={
                !linkDoctorId ||
                !(isSuperAdmin ? linkHospitalId : profile?.hospital_id) ||
                busyId === "link-save"
              }
            >
              <Link2 aria-hidden="true" />
              <span>{t.admin.linkHospitalButton}</span>
            </BigButton>
          </form>

          {links.length > 0 && (
            <div className="border-t-2 border-[#D5EDE0] pt-4 space-y-2.5">
              {links
                .filter((l) =>
                  isSuperAdmin ? true : l.hospital_id === profile?.hospital_id
                )
                .slice(0, 12)
                .map((l) => {
                  const doc = uniqueVerifiedDoctors.find(
                    (d) => d.doctor_id === l.doctor_id
                  );
                  const hosp = hospitalById.get(l.hospital_id);
                  if (!doc || !hosp) return null;
                  return (
                    <p
                      key={l.id}
                      className="text-[0.95rem] text-[#1B4838] flex items-start gap-2.5 break-words"
                    >
                      <Building2
                        className="size-5 text-[#17724B] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">
                        {doc.display_name} → {hosp.name} ({hosp.city})
                      </span>
                    </p>
                  );
                })}
            </div>
          )}
        </div>
      </InfoCard>

      {/* Confirm Reject Nurse Dialog */}
      <ConfirmDialog
        open={Boolean(confirmRejectNurse)}
        description={t.confirmDialog.rejectApplicationBody.replace(
          "{name}",
          confirmRejectNurse?.full_name || "Applicant"
        )}
        confirmLabel={t.admin.rejectButton}
        cancelLabel={t.common.cancel}
        busy={busyId === confirmRejectNurse?.id}
        onConfirm={() => void handleRejectNurseConfirmed()}
        onCancel={() => setConfirmRejectNurse(null)}
      />

      {/* 60s Credential Viewer Modal */}
      {previewTitle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nurse-cred-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E22]/70 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#5C9D7B] bg-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D5EDE0] bg-[#E3F2EA] px-5 py-4">
              <h2
                id="nurse-cred-preview-title"
                className="min-w-0 flex-1 break-words text-[1.1rem] font-bold text-[#0B2E22]"
              >
                {previewTitle}
              </h2>
              <BigButton
                type="button"
                variant="outline"
                fullWidthMobile={false}
                onClick={() => {
                  setPreviewTitle(null);
                  setPreviewUrl(null);
                }}
              >
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </BigButton>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-white">
              {previewLoading ? (
                <div className="py-12 text-center text-[1rem] text-[#1B4838]">
                  {t.records.loadingFile}
                </div>
              ) : previewUrl ? (
                previewUrl.toLowerCase().includes(".pdf") ? (
                  <iframe
                    src={previewUrl}
                    title={previewTitle}
                    className="h-[65vh] w-full rounded-xl border-2 border-[#B8DEC9]"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={previewTitle}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[65vh] max-w-full w-auto rounded-xl object-contain"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
      </PageContainer>
    </MfaGate>
  );
}
