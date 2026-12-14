import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  HeartHandshake,
  Lock,
  Share2,
  ShieldCheck,
  ShieldOff,
  Stethoscope,
  UserPlus,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { ConsentButtons } from "@/src/components/ui/consent-buttons";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { WaitingStatus } from "@/src/components/ui/status-banner";
import { EmergencyHelperSettings } from "@/src/components/share/EmergencyHelperSettings";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated, triggerNotificationEmail } from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import type {
  AccessGrantRow,
  AccessRequestRow,
  FileCategory,
  GrantScope,
  PatientRow,
  ShareScopeCategory,
  VerifiedDoctorViewRow,
} from "@/src/types/database";

type DurationOption = "1d" | "7d" | "30d" | "until_stop";

const SHAREABLE_CATEGORIES: ShareScopeCategory[] = [
  "prescription",
  "lab_report",
  "scan_xray",
  "discharge_summary",
  "vaccination",
  "surgery_record",
  "allergy_record",
  "insurance",
  "other",
  "family_history",
  "vitals",
  "allergies",
  "conditions",
  "medicines",
  "surgeries",
  "vaccinations",
  "visits",
  "clinical_notes",
];

interface ShareWithDoctorViewProps {
  patients: PatientRow[];
  activePatient: PatientRow | null;
  selectedPatientId: string;
  onSelectPatientId: (id: string) => void;
}

function computeExpiryIso(duration: DurationOption): string | null {
  const now = Date.now();
  if (duration === "1d") return new Date(now + 1 * 24 * 60 * 60 * 1000).toISOString();
  if (duration === "7d") return new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
  if (duration === "30d") return new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
  return null;
}

function durationToDays(duration: DurationOption): number {
  if (duration === "1d") return 1;
  if (duration === "7d") return 7;
  if (duration === "30d") return 30;
  return 0;
}

export function ShareWithDoctorView({
  patients,
  activePatient,
  selectedPatientId,
  onSelectPatientId,
}: ShareWithDoctorViewProps) {
  const { t, language } = useTranslation();
  const { user } = useAuth();

  const [requests, setRequests] = useState<AccessRequestRow[]>([]);
  const [grants, setGrants] = useState<AccessGrantRow[]>([]);
  const [verifiedDoctors, setVerifiedDoctors] = useState<VerifiedDoctorViewRow[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Active approval step ("Yes, allow" clicked on a pending request)
  const [approvingReqId, setApprovingReqId] = useState<string | null>(null);
  const [approveMode, setApproveMode] = useState<"all" | "categories">("all");
  const [approveCategories, setApproveCategories] = useState<ShareScopeCategory[]>([
    "prescription",
    "lab_report",
    "allergy_record",
    "vitals",
  ]);
  const [approveDuration, setApproveDuration] = useState<DurationOption>("7d");
  const [approvePassword, setApprovePassword] = useState("");

  // Proactive sharing controls
  const [selectedDoctorUserId, setSelectedDoctorUserId] = useState("");
  const [proactiveMode, setProactiveMode] = useState<"all" | "categories">("all");
  const [proactiveCategories, setProactiveCategories] = useState<ShareScopeCategory[]>([
    "prescription",
    "lab_report",
    "allergy_record",
    "vitals",
  ]);
  const [proactiveDuration, setProactiveDuration] =
    useState<DurationOption>("7d");
  const [proactivePassword, setProactivePassword] = useState("");
  const [proactiveBusy, setProactiveBusy] = useState(false);

  const loadShareData = useCallback(async () => {
    if (!supabase || !user || !activePatient) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await supabase.rpc("expire_stale_requests");
      const [reqsRes, grantsRes, docsRes] = await Promise.all([
        supabase
          .from("access_requests")
          .select("*")
          .eq("patient_id", activePatient.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("access_grants")
          .select("*")
          .eq("patient_id", activePatient.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("verified_doctors_view")
          .select(
            "doctor_id, display_name, specialty, is_demo, hospital_id, hospital_name, hospital_city, hospital_state, doctor_user_id"
          )
          .order("display_name"),
      ]);

      if (reqsRes.error || grantsRes.error) {
        setErrorMsg(t.share.errorLoad);
        return;
      }

      setRequests((reqsRes.data as AccessRequestRow[]) ?? []);
      setGrants((grantsRes.data as AccessGrantRow[]) ?? []);
      setVerifiedDoctors((docsRes.data as VerifiedDoctorViewRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, [user, activePatient, t.share.errorLoad]);

  useEffect(() => {
    if (user && activePatient) {
      void loadShareData();
    } else {
      setRequests([]);
      setGrants([]);
    }
  }, [user, activePatient, loadShareData]);

  const realVerifiedDoctors = useMemo(() => {
    const map = new Map<string, VerifiedDoctorViewRow>();
    for (const row of verifiedDoctors) {
      if (row.doctor_user_id && !map.has(row.doctor_user_id)) {
        map.set(row.doctor_user_id, row);
      }
    }
    return Array.from(map.values());
  }, [verifiedDoctors]);

  const nowMs = Date.now();
  const pendingRequests = requests.filter(
    (r) => r.status === "pending" && new Date(r.expires_at).getTime() > nowMs
  );
  const activeGrants = grants.filter(
    (g) =>
      g.status === "active" &&
      (!g.expires_at || new Date(g.expires_at).getTime() > nowMs)
  );

  const getCategoryLabel = (cat: ShareScopeCategory): string => {
    if (cat === "family_history") return t.records.familyHistoryButton;
    if (cat === "vitals") return t.records.vitalsButton;
    if (cat in t.share.extraCategories) {
      return t.share.extraCategories[
        cat as keyof typeof t.share.extraCategories
      ];
    }
    return t.records.categories[cat as FileCategory];
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString(
        language === "ta" ? "ta-IN" : "en-IN",
        { day: "numeric", month: "short", year: "numeric" }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  const formatScopeSummary = (grant: AccessGrantRow): string => {
    if (grant.grantee_role === "nurse" || grant.scope?.nurse_limited) {
      return t.share.scopeSummaryLimited;
    }
    if (grant.scope?.mode === "all") {
      return t.share.scopeSummaryAll;
    }
    const cats = grant.scope?.categories ?? [];
    return cats.map((c) => getCategoryLabel(c)).join(", ");
  };

  const verifyPassword = async (passwordInput: string): Promise<boolean> => {
    if (!supabase || !user?.email || !passwordInput) return false;
    const { error } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: passwordInput,
    });
    if (error) {
      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: activePatient?.id ?? null,
        action: "consent_password_failed",
        details: {},
      });
      return false;
    }
    return true;
  };

  const toggleCategory = (
    list: ShareScopeCategory[],
    setList: React.Dispatch<React.SetStateAction<ShareScopeCategory[]>>,
    cat: ShareScopeCategory
  ) => {
    setList((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleDeny = async (req: AccessRequestRow) => {
    if (!supabase || !user || !activePatient) return;
    setBusyId(req.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("respond_to_access_request", {
        target_request_id: req.id,
        decision: "denied",
      });

      if (error) {
        setErrorMsg(error.message || t.share.errorAction);
        return;
      }

      if (approvingReqId === req.id) {
        setApprovingReqId(null);
        setApprovePassword("");
      }
      setFeedback(t.share.sharingDenied);
      emitNotificationsUpdated();
      await loadShareData();
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmApprove = async (req: AccessRequestRow) => {
    if (!supabase || !user || !activePatient) return;
    setErrorMsg(null);
    setFeedback(null);

    if (req.requester_role !== "nurse" && approveMode === "categories" && approveCategories.length === 0) {
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return;
    }

    setBusyId(req.id);
    try {
      const passwordOk = await verifyPassword(approvePassword);
      if (!passwordOk) {
        setErrorMsg(t.share.passwordWrong);
        return;
      }

      const isNurse = req.requester_role === "nurse";
      const scope: GrantScope = isNurse
        ? {
            mode: "categories",
            categories: ["vitals", "allergy_record"],
            nurse_limited: true,
          }
        : approveMode === "all"
          ? { mode: "all", categories: [], nurse_limited: false }
          : { mode: "categories", categories: approveCategories, nurse_limited: false };

      const { error: rpcErr } = await supabase.rpc("respond_to_access_request", {
        target_request_id: req.id,
        decision: "approved",
        grant_scope: scope,
        grant_duration_days: durationToDays(approveDuration),
      });

      if (rpcErr) {
        setErrorMsg(
          rpcErr.message.toLowerCase().includes("expired")
            ? t.notifications.expiredError
            : rpcErr.message || t.share.errorAction
        );
        return;
      }

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "access_approved",
        patientId: activePatient.id,
        accessRequestId: req.id,
      });

      setApprovingReqId(null);
      setApprovePassword("");
      setFeedback(t.share.sharingSaved);
      await loadShareData();
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async (grant: AccessGrantRow) => {
    if (!supabase || !user || !activePatient) return;
    setBusyId(grant.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from("access_grants")
        .update({ status: "revoked" })
        .eq("id", grant.id);

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: activePatient.id,
        action: "access_grant_revoked",
        details: { grant_id: grant.id, grantee_user_id: grant.grantee_user_id },
      });

      setFeedback(t.share.sharingStopped);
      await loadShareData();
    } finally {
      setBusyId(null);
    }
  };

  const handleProactiveShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !activePatient || !selectedDoctorUserId) return;
    setErrorMsg(null);
    setFeedback(null);

    if (proactiveMode === "categories" && proactiveCategories.length === 0) {
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return;
    }

    setProactiveBusy(true);
    try {
      const passwordOk = await verifyPassword(proactivePassword);
      if (!passwordOk) {
        setErrorMsg(t.share.passwordWrong);
        return;
      }

      const chosenDoc = realVerifiedDoctors.find(
        (d) => d.doctor_user_id === selectedDoctorUserId
      );
      const scope: GrantScope =
        proactiveMode === "all"
          ? { mode: "all", categories: [], nurse_limited: false }
          : {
              mode: "categories",
              categories: proactiveCategories,
              nurse_limited: false,
            };
      const expiresAt = computeExpiryIso(proactiveDuration);

      const { error } = await supabase.from("access_grants").insert({
        patient_id: activePatient.id,
        grantee_user_id: selectedDoctorUserId,
        grantee_role: "doctor",
        hospital_id: chosenDoc?.hospital_id ?? null,
        grantee_name: chosenDoc?.display_name ?? null,
        hospital_name: chosenDoc?.hospital_name ?? null,
        scope,
        expires_at: expiresAt,
        status: "active",
        granted_by: user.id,
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: activePatient.id,
        action: "access_grant_proactive",
        details: {
          grantee_user_id: selectedDoctorUserId,
          scope,
          expires_at: expiresAt,
        },
      });

      setSelectedDoctorUserId("");
      setProactivePassword("");
      setFeedback(t.share.sharingSaved);
      await loadShareData();
    } finally {
      setProactiveBusy(false);
    }
  };

  if (!activePatient) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">
          {t.share.pageTitle}
        </h1>
        <EmptyState
          icon={<CreditCard className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <Button asChild size="lg">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.share.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.share.pageSubtitle}</p>
        </div>

        <Button asChild variant="outline" size="lg">
          <Link to="/app/audit">
            <ShieldCheck aria-hidden="true" />
            <span>{t.audit.viewAuditLink}</span>
          </Link>
        </Button>
      </div>

      {patients.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="share-patient-select" className="mb-0">
            {t.healthCard.selectCardLabel}:
          </Label>
          <select
            id="share-patient-select"
            value={selectedPatientId || activePatient.id}
            onChange={(e) => onSelectPatientId(e.target.value)}
            className="min-h-[48px] rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base font-semibold text-[#0F3D2E]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </div>
      )}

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

      {/* 1. Pending requests */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Clock className="size-6 text-[#8A4F08]" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-[#0F3D2E]">
            {t.share.pendingTitle}
          </h2>
        </div>

        {loading ? (
          <Card>
            <CardContent className="p-6 text-center text-lg text-[#2A5C4A]">
              {t.common.loading}
            </CardContent>
          </Card>
        ) : pendingRequests.length === 0 ? (
          <WaitingStatus message={t.share.pendingEmpty} />
        ) : (
          <div className="space-y-4">
            {pendingRequests.map((req) => {
              const isNurse = req.requester_role === "nurse";
              const heading = (
                isNurse ? t.share.clinicRequestPrompt : t.share.requestPrompt
              )
                .replace("{name}", req.requester_name || (isNurse ? "Nurse" : "Doctor"))
                .replace("{hospital}", req.hospital_name || t.nav.clinic);
              const isApproving = approvingReqId === req.id;

              return (
                <Card key={req.id} className="border-2 border-[#1F8A5B]">
                  <CardContent className="p-6 space-y-5">
                    <div className="space-y-1.5">
                      <h3 className="text-xl font-bold text-[#0F3D2E]">
                        {heading}
                      </h3>
                      {req.reason && (
                        <p className="text-base text-[#0F3D2E]">
                          <span className="font-semibold">
                            {t.share.reasonLabel}:{" "}
                          </span>
                          {req.reason}
                        </p>
                      )}
                    </div>

                    {!isApproving ? (
                      <ConsentButtons
                        onAllow={() => {
                          setApprovingReqId(req.id);
                          setApprovePassword("");
                          setErrorMsg(null);
                        }}
                        onDeny={() => void handleDeny(req)}
                        disabled={busyId === req.id}
                      />
                    ) : (
                      <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-5 space-y-5">
                        {/* WHAT */}
                        <div className="space-y-2.5">
                          <p className="text-base font-bold text-[#0F3D2E]">
                            {t.share.scopeLabel}
                          </p>
                          {isNurse ? (
                            <p className="rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base font-medium text-[#0F3D2E]">
                              {t.share.scopeNurseLimited}
                            </p>
                          ) : (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <button
                                  type="button"
                                  onClick={() => setApproveMode("all")}
                                  className={`min-h-[52px] rounded-xl border px-4 py-3 text-left text-base font-semibold cursor-pointer ${
                                    approveMode === "all"
                                      ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                                      : "border-[#B8DEC9] bg-white text-[#0F3D2E]"
                                  }`}
                                >
                                  {t.share.scopeAll}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setApproveMode("categories")}
                                  className={`min-h-[52px] rounded-xl border px-4 py-3 text-left text-base font-semibold cursor-pointer ${
                                    approveMode === "categories"
                                      ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                                      : "border-[#B8DEC9] bg-white text-[#0F3D2E]"
                                  }`}
                                >
                                  {t.share.scopePick}
                                </button>
                              </div>

                              {approveMode === "categories" && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                                  {SHAREABLE_CATEGORIES.map((cat) => {
                                    const checked = approveCategories.includes(cat);
                                    return (
                                      <label
                                        key={cat}
                                        className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-semibold cursor-pointer ${
                                          checked
                                            ? "border-[#1F8A5B] bg-white text-[#0F3D2E]"
                                            : "border-[#B8DEC9] bg-white/70 text-[#2A5C4A]"
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            toggleCategory(
                                              approveCategories,
                                              setApproveCategories,
                                              cat
                                            )
                                          }
                                          className="size-4 accent-[#1F8A5B]"
                                        />
                                        <span>{getCategoryLabel(cat)}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* FOR HOW LONG */}
                        <div className="space-y-2">
                          <Label htmlFor={`approve-duration-${req.id}`}>
                            {t.share.durationLabel}
                          </Label>
                          <select
                            id={`approve-duration-${req.id}`}
                            value={approveDuration}
                            onChange={(e) =>
                              setApproveDuration(e.target.value as DurationOption)
                            }
                            className="flex min-h-[52px] w-full max-w-sm rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
                          >
                            <option value="1d">{t.share.durationToday}</option>
                            <option value="7d">{t.share.durationWeek}</option>
                            <option value="30d">{t.share.durationMonth}</option>
                            <option value="until_stop">
                              {t.share.durationUntilStop}
                            </option>
                          </select>
                        </div>

                        {/* CONFIRM PASSWORD */}
                        <div className="space-y-2">
                          <Label htmlFor={`approve-pass-${req.id}`}>
                            {t.share.passwordLabel}
                          </Label>
                          <Input
                            id={`approve-pass-${req.id}`}
                            type="password"
                            autoComplete="current-password"
                            value={approvePassword}
                            onChange={(e) => setApprovePassword(e.target.value)}
                            placeholder={t.share.passwordPlaceholder}
                          />
                          <p className="text-sm text-[#2A5C4A]">
                            {t.share.passwordHint}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <Button
                            type="button"
                            size="lg"
                            disabled={busyId === req.id || !approvePassword}
                            onClick={() => void handleConfirmApprove(req)}
                          >
                            <Lock aria-hidden="true" />
                            <span>{t.common.yesAllow}</span>
                          </Button>
                          <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            onClick={() => {
                              setApprovingReqId(null);
                              setApprovePassword("");
                            }}
                          >
                            <span>{t.common.cancel}</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Currently shared with + RED Stop sharing button */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="size-6 text-[#1F8A5B]" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-[#0F3D2E]">
            {t.share.activeTitle}
          </h2>
        </div>

        {activeGrants.length === 0 ? (
          <EmptyState
            icon={<Share2 className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
            title={t.share.activeEmptyTitle}
            description={t.share.activeEmptyBody}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeGrants.map((grant) => (
              <Card key={grant.id}>
                <CardContent className="p-6 flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <Stethoscope
                        className="size-5 text-[#1F8A5B] shrink-0"
                        aria-hidden="true"
                      />
                      <h3 className="text-lg font-bold text-[#0F3D2E]">
                        {grant.grantee_name ||
                          (grant.grantee_role === "nurse" ? "Clinic Nurse" : "Doctor")}
                      </h3>
                    </div>
                    {grant.hospital_name && (
                      <p className="text-sm text-[#2A5C4A]">
                        {grant.hospital_name}
                      </p>
                    )}
                    <p className="text-sm font-semibold text-[#0F3D2E]">
                      {formatScopeSummary(grant)}
                    </p>
                    <p className="text-sm text-[#2A5C4A]">
                      {t.share.sharedSince.replace(
                        "{date}",
                        formatDate(grant.starts_at)
                      )}
                    </p>
                    <p className="text-sm font-medium text-[#0F3D2E]">
                      {grant.expires_at
                        ? t.share.expiresOn.replace(
                            "{date}",
                            formatDate(grant.expires_at)
                          )
                        : t.share.noExpiry}
                    </p>
                    {grant.granted_via_emergency_helper && (
                      <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B45B] bg-[#FFF4DF] px-2.5 py-1 text-xs font-bold text-[#8A4F08]">
                        <HeartHandshake className="size-3.5" aria-hidden="true" />
                        <span>{t.audit.emergencyHelperTag}</span>
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="coral"
                    size="lg"
                    disabled={busyId === grant.id}
                    onClick={() => void handleRevoke(grant)}
                  >
                    <ShieldOff aria-hidden="true" />
                    <span>{t.share.stopSharing}</span>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 3. Proactive sharing with verified doctors */}
      <Card>
        <CardHeader>
          <CardTitle>{t.share.proactiveTitle}</CardTitle>
          <p className="text-base text-[#2A5C4A]">{t.share.proactiveHelp}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProactiveShare} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="proactive-doctor-select">
                  {t.share.selectDoctorLabel}
                </Label>
                <select
                  id="proactive-doctor-select"
                  value={selectedDoctorUserId}
                  onChange={(e) => setSelectedDoctorUserId(e.target.value)}
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                >
                  <option value="">{t.share.selectDoctorPlaceholder}</option>
                  {realVerifiedDoctors.map((doc) => (
                    <option
                      key={doc.doctor_user_id!}
                      value={doc.doctor_user_id!}
                    >
                      {doc.display_name} — {doc.specialty}
                      {doc.hospital_name ? ` (${doc.hospital_name})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="proactive-duration-select">
                  {t.share.durationLabel}
                </Label>
                <select
                  id="proactive-duration-select"
                  value={proactiveDuration}
                  onChange={(e) =>
                    setProactiveDuration(e.target.value as DurationOption)
                  }
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                >
                  <option value="1d">{t.share.durationToday}</option>
                  <option value="7d">{t.share.durationWeek}</option>
                  <option value="30d">{t.share.durationMonth}</option>
                  <option value="until_stop">{t.share.durationUntilStop}</option>
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-base font-semibold text-[#0F3D2E]">
                {t.share.scopeLabel}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setProactiveMode("all")}
                  className={`min-h-[52px] rounded-xl border px-4 py-3 text-left text-base font-semibold cursor-pointer ${
                    proactiveMode === "all"
                      ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                      : "border-[#B8DEC9] bg-white text-[#0F3D2E]"
                  }`}
                >
                  {t.share.scopeAll}
                </button>
                <button
                  type="button"
                  onClick={() => setProactiveMode("categories")}
                  className={`min-h-[52px] rounded-xl border px-4 py-3 text-left text-base font-semibold cursor-pointer ${
                    proactiveMode === "categories"
                      ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                      : "border-[#B8DEC9] bg-white text-[#0F3D2E]"
                  }`}
                >
                  {t.share.scopePick}
                </button>
              </div>

              {proactiveMode === "categories" && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SHAREABLE_CATEGORIES.map((cat) => {
                    const checked = proactiveCategories.includes(cat);
                    return (
                      <label
                        key={cat}
                        className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-semibold cursor-pointer ${
                          checked
                            ? "border-[#1F8A5B] bg-[#EAF6EF] text-[#0F3D2E]"
                            : "border-[#B8DEC9] bg-white text-[#2A5C4A]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleCategory(
                              proactiveCategories,
                              setProactiveCategories,
                              cat
                            )
                          }
                          className="size-4 accent-[#1F8A5B]"
                        />
                        <span>{getCategoryLabel(cat)}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="proactive-pass">{t.share.passwordLabel}</Label>
              <Input
                id="proactive-pass"
                type="password"
                autoComplete="current-password"
                value={proactivePassword}
                onChange={(e) => setProactivePassword(e.target.value)}
                placeholder={t.share.passwordPlaceholder}
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={!selectedDoctorUserId || !proactivePassword || proactiveBusy}
            >
              <Lock aria-hidden="true" />
              <span>{t.share.shareNowButton}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 4. Optional Emergency Helper ("Who can say yes for me if I can't?", OFF by default) */}
      <EmergencyHelperSettings patient={activePatient} />
    </div>
  );
}
