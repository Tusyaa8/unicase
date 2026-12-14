import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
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

export function AdminPage() {
  const { t } = useTranslation();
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
  const [feedback, setFeedback] = useState<string | null>(null);

  // Nurse rejection reason UI
  const [rejectingNurseId, setRejectingNurseId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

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

      if (hospitalsRes.data) {
        setHospitals(hospitalsRes.data as HospitalRow[]);
      }
      if (viewRes.data) {
        setVerifiedDoctorsView(viewRes.data as VerifiedDoctorViewRow[]);
      }
      if (linksRes.data) {
        setLinks(linksRes.data as DoctorHospitalLinkRow[]);
      }
      if (nursesRes.data) {
        setPendingNurses((nursesRes.data as NurseRow[]) ?? []);
      }

      if (isHospitalAdmin && profile?.hospital_id) {
        setLinkHospitalId(profile.hospital_id);
      }

      if (isSuperAdmin) {
        const { data: profsData } = await supabase
          .from("profiles")
          .select("*")
          .order("full_name");

        if (profsData) {
          const profs = profsData as ProfileRow[];
          setProfilesList(profs);
          if (profs.length > 0 && !selectedUserId) {
            setSelectedUserId(profs[0].id);
            setSelectedRole(profs[0].role);
            setSelectedHospitalId(profs[0].hospital_id ?? "");
          }
        }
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
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("approve_nurse_application", {
        target_nurse_id: nurse.id,
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      setFeedback(`${nurse.full_name} — ${t.admin.approveButton}`);
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectNurse = async (nurse: NurseRow) => {
    if (!supabase) return;
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setErrorMsg(t.admin.rejectReasonRequired);
      return;
    }
    setBusyId(nurse.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("reject_nurse_application", {
        target_nurse_id: nurse.id,
        reason: clean,
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      setRejectingNurseId(null);
      setRejectReason("");
      setFeedback(`${nurse.full_name} — ${t.admin.rejectButton}`);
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
    setFeedback(null);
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
        setErrorMsg(t.share.errorAction);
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

      setFeedback(t.admin.roleUpdatedMessage);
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
    setFeedback(null);
    try {
      const { error } = await supabase.from("doctor_hospitals").upsert(
        {
          doctor_id: linkDoctorId,
          hospital_id: targetHospitalId,
        },
        { onConflict: "doctor_id,hospital_id" }
      );

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: "doctor_linked_to_hospital",
        details: { doctor_id: linkDoctorId, hospital_id: targetHospitalId },
      });

      setFeedback(t.admin.linkedMessage);
      setLinkDoctorId("");
      await loadAdminData();
    } finally {
      setBusyId(null);
    }
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.admin.title}</h1>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<Building2 className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <Button asChild size="lg">
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!isSuperAdmin && !isHospitalAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<Building2 className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <Button asChild size="lg" variant="outline">
              <Link to="/">
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const myHospital = profile?.hospital_id
    ? hospitalById.get(profile.hospital_id)
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.admin.title}</h1>
          <p className="text-lg text-[#2A5C4A]">
            {myHospital ? `${myHospital.name} (${myHospital.city}) — ` : ""}
            {t.admin.subtitle}
          </p>
        </div>

        {isSuperAdmin && (
          <Button asChild size="lg">
            <Link to="/admin/doctors">
              <ShieldCheck aria-hidden="true" />
              <span>{t.admin.doctorQueueLink}</span>
            </Link>
          </Button>
        )}
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
        >
          <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Pending Nurses Queue (Hospital Admin for their hospital + Super Admin) */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-[#0F3D2E]">
          {t.admin.pendingNursesTitle} ({pendingNurses.length})
        </h2>

        {pendingNurses.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-base text-[#2A5C4A]">
              {t.admin.pendingNursesEmpty}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {pendingNurses.map((nurse) => (
              <Card key={nurse.id} className="border-2 border-[#1F8A5B]">
                <CardContent className="p-6 space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-[#0F3D2E]">
                      {nurse.full_name || nurse.user_id.slice(0, 8)}
                    </h3>
                    <p className="text-base text-[#2A5C4A]">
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

                  <div className="flex flex-wrap gap-3">
                    {nurse.id_document_path && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          void openCredentialPreview(
                            `${nurse.full_name} — ${t.admin.viewIdDoc}`,
                            nurse.id_document_path
                          )
                        }
                      >
                        <ExternalLink aria-hidden="true" />
                        <span>{t.admin.viewIdDoc}</span>
                      </Button>
                    )}
                    {nurse.certificate_path && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          void openCredentialPreview(
                            `${nurse.full_name} — ${t.admin.viewCertificate}`,
                            nurse.certificate_path
                          )
                        }
                      >
                        <FileText aria-hidden="true" />
                        <span>{t.admin.viewCertificate}</span>
                      </Button>
                    )}
                  </div>

                  {rejectingNurseId === nurse.id ? (
                    <div className="rounded-xl border border-[#C23B22] bg-[#FDECE8] p-4 space-y-3">
                      <Label htmlFor={`reject-nurse-${nurse.id}`}>
                        {t.admin.rejectReasonLabel}
                      </Label>
                      <Input
                        id={`reject-nurse-${nurse.id}`}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={t.admin.rejectReasonPlaceholder}
                      />
                      <div className="flex flex-wrap gap-3">
                        <Button
                          type="button"
                          variant="coral"
                          disabled={busyId === nurse.id}
                          onClick={() => void handleRejectNurse(nurse)}
                        >
                          <XCircle aria-hidden="true" />
                          <span>{t.admin.rejectButton}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setRejectingNurseId(null);
                            setRejectReason("");
                          }}
                        >
                          <span>{t.common.cancel}</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3 pt-1">
                      <Button
                        type="button"
                        size="lg"
                        disabled={busyId === nurse.id}
                        onClick={() => void handleApproveNurse(nurse)}
                      >
                        <ShieldCheck aria-hidden="true" />
                        <span>{t.admin.approveButton}</span>
                      </Button>
                      <Button
                        type="button"
                        size="lg"
                        variant="outline"
                        disabled={busyId === nurse.id}
                        onClick={() => {
                          setRejectingNurseId(nurse.id);
                          setRejectReason("");
                        }}
                      >
                        <XCircle aria-hidden="true" />
                        <span>{t.admin.rejectButton}</span>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Super Admin: Assign Role & Hospital */}
      {isSuperAdmin && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Users className="size-5 text-[#1F8A5B]" aria-hidden="true" />
              <CardTitle>{t.admin.rolesSectionTitle}</CardTitle>
            </div>
            <p className="text-base text-[#2A5C4A]">{t.admin.rolesHelp}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveUserRole} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="admin-user-select">
                    {t.register.yourNameLabel}
                  </Label>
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
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                  >
                    {profilesList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name || p.id.slice(0, 8)} ({p.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-role-select">{t.admin.roleLabel}</Label>
                  <select
                    id="admin-role-select"
                    value={selectedRole}
                    onChange={(e) =>
                      setSelectedRole(e.target.value as UserRole)
                    }
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-hospital-select">
                    {t.admin.hospitalLabel}
                  </Label>
                  <select
                    id="admin-hospital-select"
                    value={selectedHospitalId}
                    onChange={(e) => setSelectedHospitalId(e.target.value)}
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                  >
                    <option value="">{t.admin.noHospital}</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.city})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={!selectedUserId || busyId === "role-save"}
              >
                <UserCheck aria-hidden="true" />
                <span>{t.admin.saveRoleButton}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Link Verified Doctor to Hospital */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2.5">
            <Link2 className="size-5 text-[#1F8A5B]" aria-hidden="true" />
            <CardTitle>{t.admin.linkDoctorTitle}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleLinkDoctorHospital} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="admin-link-doctor">
                  {t.admin.selectDoctorLabel}
                </Label>
                <select
                  id="admin-link-doctor"
                  value={linkDoctorId}
                  onChange={(e) => setLinkDoctorId(e.target.value)}
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                >
                  <option value="">{t.share.selectDoctorPlaceholder}</option>
                  {uniqueVerifiedDoctors.map((doc) => (
                    <option key={doc.doctor_id} value={doc.doctor_id}>
                      {doc.display_name} — {doc.specialty}
                    </option>
                  ))}
                </select>
              </div>

              {isSuperAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="admin-link-hospital">
                    {t.admin.hospitalLabel}
                  </Label>
                  <select
                    id="admin-link-hospital"
                    value={linkHospitalId}
                    onChange={(e) => setLinkHospitalId(e.target.value)}
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                  >
                    <option value="">{t.admin.noHospital}</option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.city})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={
                !linkDoctorId ||
                !(isSuperAdmin ? linkHospitalId : profile?.hospital_id) ||
                busyId === "link-save"
              }
            >
              <Link2 aria-hidden="true" />
              <span>{t.admin.linkHospitalButton}</span>
            </Button>
          </form>

          {links.length > 0 && (
            <div className="border-t border-[#CFEBDD] pt-4 space-y-2">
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
                      className="text-sm text-[#2A5C4A] flex items-center gap-2"
                    >
                      <Building2
                        className="size-4 text-[#1F8A5B] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {doc.display_name} → {hosp.name} ({hosp.city})
                      </span>
                    </p>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 60s Credential Viewer Modal */}
      {previewTitle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nurse-cred-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3D2E]/65 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#B8DEC9] bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-[#B8DEC9] bg-[#EAF6EF] px-5 py-4">
              <h2
                id="nurse-cred-preview-title"
                className="truncate text-lg font-bold text-[#0F3D2E]"
              >
                {previewTitle}
              </h2>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPreviewTitle(null);
                  setPreviewUrl(null);
                }}
              >
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-white">
              {previewLoading ? (
                <div className="py-12 text-center text-lg text-[#2A5C4A]">
                  {t.records.loadingFile}
                </div>
              ) : previewUrl ? (
                previewUrl.toLowerCase().includes(".pdf") ? (
                  <iframe
                    src={previewUrl}
                    title={previewTitle}
                    className="h-[65vh] w-full rounded-xl border border-[#B8DEC9]"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={previewTitle}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[65vh] w-auto rounded-xl object-contain"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
