import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightLeft,
  Bell,
  Check,
  Clock,
  HeartHandshake,
  Lock,
  LogIn,
  ShieldCheck,
  X,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { ConsentButtons } from "@/src/components/ui/consent-buttons";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated, triggerNotificationEmail } from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import type {
  AccessRequestRow,
  NotificationRow,
  PatientRow,
  PatientTransferItem,
} from "@/src/types/database";

type DurationOption = "1d" | "7d" | "30d" | "until_stop";

function durationToDays(duration: DurationOption): number {
  if (duration === "1d") return 1;
  if (duration === "7d") return 7;
  if (duration === "30d") return 30;
  return 0;
}

interface PendingTransferCardData {
  transfer: PatientTransferItem;
  patient: PatientRow;
  isDelegate: boolean;
}

interface PendingAccessCardData {
  request: AccessRequestRow;
  patient: PatientRow;
  isDelegate: boolean;
}

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

export function PatientNotificationsPage() {
  const { t, language } = useTranslation();
  const { showToast } = useToast();
  const { isConfigured, user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [pendingTransfers, setPendingTransfers] = useState<PendingTransferCardData[]>([]);
  const [pendingAccesses, setPendingAccesses] = useState<PendingAccessCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active approval confirmation panel state
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [duration, setDuration] = useState<DurationOption>("7d");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const client = supabase;
    if (!client || !user) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await client.rpc("expire_stale_requests");

      const [notifRes, patientsRes, helpersRes] = await Promise.all([
        client
          .from("notifications")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(60),
        client
          .from("patients")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: true }),
        client
          .from("emergency_helpers")
          .select("patient_id, is_enabled")
          .eq("helper_user_id", user.id)
          .eq("is_enabled", true),
      ]);

      if (!notifRes.error) {
        setNotifications((notifRes.data as NotificationRow[]) ?? []);
      }

      const visiblePatients = (patientsRes.data as PatientRow[]) ?? [];
      const helperPatientIds = new Set(
        ((helpersRes.data as Array<{ patient_id: string }>) ?? []).map(
          (h) => h.patient_id
        )
      );

      if (visiblePatients.length === 0) {
        setPendingTransfers([]);
        setPendingAccesses([]);
        return;
      }

      const patientMap = new Map(visiblePatients.map((p) => [p.id, p]));
      const patientIds = visiblePatients.map((p) => p.id);

      const [accessRes, ...transferResults] = await Promise.all([
        client
          .from("access_requests")
          .select("*")
          .in("patient_id", patientIds)
          .eq("status", "pending")
          .order("created_at", { ascending: false }),
        ...patientIds.map((pid) =>
          client.rpc("get_patient_transfer_requests", { target_patient_id: pid })
        ),
      ]);

      const nowMs = Date.now();

      const accessCards: PendingAccessCardData[] = [];
      for (const req of (accessRes.data as AccessRequestRow[]) ?? []) {
        if (new Date(req.expires_at).getTime() <= nowMs) continue;
        const patient = patientMap.get(req.patient_id);
        if (!patient) continue;
        const isOwner =
          patient.owner_user_id === user.id || patient.guardian_user_id === user.id;
        accessCards.push({
          request: req,
          patient,
          isDelegate: !isOwner && helperPatientIds.has(patient.id),
        });
      }
      setPendingAccesses(accessCards);

      const transferCards: PendingTransferCardData[] = [];
      for (const res of transferResults) {
        if (res.error || !Array.isArray(res.data)) continue;
        for (const tr of res.data as PatientTransferItem[]) {
          if (tr.status !== "pending") continue;
          if (new Date(tr.expires_at).getTime() <= nowMs) continue;
          const patient = patientMap.get(tr.patient_id);
          if (!patient) continue;
          const isOwner =
            patient.owner_user_id === user.id || patient.guardian_user_id === user.id;
          transferCards.push({
            transfer: tr,
            patient,
            isDelegate: !isOwner && helperPatientIds.has(patient.id),
          });
        }
      }
      setPendingTransfers(transferCards);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isConfigured && user) {
      void loadAll();
    } else {
      setLoading(false);
    }
  }, [isConfigured, user, loadAll]);

  const verifyPassword = async (
    passwordInput: string,
    patientId: string
  ): Promise<boolean> => {
    if (!supabase || !user?.email || !passwordInput) return false;
    const { error } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: passwordInput,
    });
    if (error) {
      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: patientId,
        action: "consent_password_failed",
        details: {},
      });
      return false;
    }
    return true;
  };

  const handleMarkRead = async (notifId: string) => {
    if (!supabase || !user) return;
    const nowIso = new Date().toISOString();
    await supabase
      .from("notifications")
      .update({ read_at: nowIso })
      .eq("id", notifId)
      .eq("user_id", user.id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, read_at: nowIso } : n))
    );
    emitNotificationsUpdated();
  };

  const handleMarkAllRead = async () => {
    if (!supabase || !user) return;
    const nowIso = new Date().toISOString();
    await supabase
      .from("notifications")
      .update({ read_at: nowIso })
      .eq("user_id", user.id)
      .is("read_at", null);
    setNotifications((prev) =>
      prev.map((n) => (n.read_at ? n : { ...n, read_at: nowIso }))
    );
    emitNotificationsUpdated();
  };

  const handleTransferDecision = async (
    card: PendingTransferCardData,
    decision: "approved" | "denied"
  ) => {
    if (!supabase || !user) return;
    const key = `transfer-${card.transfer.id}`;
    setErrorMsg(null);
    setPasswordError(null);
    setBusyKey(key);

    try {
      if (decision === "approved") {
        const ok = await verifyPassword(password, card.patient.id);
        if (!ok) {
          setPasswordError(t.share.passwordWrong);
          return;
        }
      }

      const { error } = await supabase.rpc("respond_to_transfer_request", {
        target_transfer_id: card.transfer.id,
        decision,
        grant_scope: { mode: "all", categories: [], nurse_limited: false },
        grant_duration_days: durationToDays(duration),
      });

      if (error) {
        setErrorMsg(
          error.message.toLowerCase().includes("expired")
            ? t.notifications.expiredError
            : error.message || t.share.errorAction
        );
        return;
      }

      if (decision === "approved") {
        void triggerNotificationEmail({
          event: "transfer_approved",
          patientId: card.patient.id,
          transferRequestId: card.transfer.id,
        });
      }

      setActiveKey(null);
      setPassword("");
      setPasswordError(null);
      showToast(
        decision === "approved"
          ? t.notifications.approvedNotice
          : t.notifications.deniedNotice,
        decision === "approved" ? "success" : "info"
      );
      emitNotificationsUpdated();
      await loadAll();
    } finally {
      setBusyKey(null);
    }
  };

  const handleAccessDecision = async (
    card: PendingAccessCardData,
    decision: "approved" | "denied"
  ) => {
    if (!supabase || !user) return;
    const key = `access-${card.request.id}`;
    setErrorMsg(null);
    setPasswordError(null);
    setBusyKey(key);

    try {
      if (decision === "approved") {
        const ok = await verifyPassword(password, card.patient.id);
        if (!ok) {
          setPasswordError(t.share.passwordWrong);
          return;
        }
      }

      const scope =
        card.request.requester_role === "nurse"
          ? {
              mode: "categories",
              categories: ["vitals", "allergy_record"],
              nurse_limited: true,
            }
          : { mode: "all", categories: [], nurse_limited: false };

      const { error } = await supabase.rpc("respond_to_access_request", {
        target_request_id: card.request.id,
        decision,
        grant_scope: scope,
        grant_duration_days: durationToDays(duration),
      });

      if (error) {
        setErrorMsg(
          error.message.toLowerCase().includes("expired")
            ? t.notifications.expiredError
            : error.message || t.share.errorAction
        );
        return;
      }

      if (decision === "approved") {
        void triggerNotificationEmail({
          event: "access_approved",
          patientId: card.patient.id,
          accessRequestId: card.request.id,
        });
      }

      setActiveKey(null);
      setPassword("");
      setPasswordError(null);
      showToast(
        decision === "approved"
          ? t.notifications.approvedNotice
          : t.notifications.deniedNotice,
        decision === "approved" ? "success" : "info"
      );
      emitNotificationsUpdated();
      await loadAll();
    } finally {
      setBusyKey(null);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(
        language === "ta" ? "ta-IN" : "en-IN",
        { day: "numeric", month: "short", year: "numeric" }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(
        language === "ta" ? "ta-IN" : "en-IN",
        {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }
      );
    } catch {
      return iso.slice(0, 16);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.notifications.pageTitle}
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
          icon={<Bell className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <BigButton asChild>
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <PageContainer className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.notifications.pageTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.notifications.pageSubtitle}
          </p>
        </div>

        {unreadCount > 0 && (
          <BigButton
            type="button"
            variant="outline"
            onClick={() => void handleMarkAllRead()}
          >
            <Check aria-hidden="true" />
            <span>{t.notifications.markAllRead}</span>
          </BigButton>
        )}
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {/* 1. Plain-sentence pending transfer & sharing requests */}
      <section className="space-y-4 min-w-0">
        <div className="space-y-1">
          <h2 className="text-[1.35rem] sm:text-[1.5rem] font-bold text-[#0B2E22] break-words">
            {t.notifications.pendingDecisionsTitle}
          </h2>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.notifications.pendingDecisionsSubtitle}
          </p>
        </div>

        {pendingTransfers.length === 0 && pendingAccesses.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-[1rem] text-[#1B4838]">
              {t.notifications.noPendingDecisions}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Hospital transfer cards */}
            {pendingTransfers.map((card) => {
              const key = `transfer-${card.transfer.id}`;
              const isOpen = activeKey === key;
              const prompt = t.notifications.transferPrompt
                .replace("{doctor}", card.transfer.requesting_doctor_name || "Doctor")
                .replace("{toHospital}", card.transfer.to_hospital_name || t.nav.clinic);

              return (
                <Card key={key} className="border-2 border-[#17724B]">
                  <CardContent className="p-5 sm:p-6 space-y-5">
                    {card.isDelegate && (
                      <div className="flex items-start gap-3 rounded-xl border-2 border-[#E7B673] bg-[#FFF4DF] p-4 text-[1rem] text-[#7A4405]">
                        <HeartHandshake className="size-6 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="font-bold break-words">
                            {t.notifications.delegateBannerTitle}
                          </p>
                          <p className="break-words">
                            {t.notifications.delegateBannerBody.replace(
                              "{patient}",
                              card.patient.full_name
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[0.95rem] font-bold text-[#17724B]">
                        <ArrowRightLeft className="size-4 shrink-0" aria-hidden="true" />
                        <span className="break-words">
                          {card.patient.full_name} ({card.patient.universal_id})
                        </span>
                      </div>
                      <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                        {prompt}
                      </h3>
                      <p className="text-[1rem] text-[#1B4838] break-words">
                        {t.notifications.transferFromLine
                          .replace(
                            "{fromHospital}",
                            card.transfer.from_hospital_name || t.healthCard.notSet
                          )
                          .replace(
                            "{fromDoctor}",
                            card.transfer.from_doctor_name || t.healthCard.notSet
                          )}
                      </p>
                      <p className="text-[1rem] text-[#0B2E22] break-words">
                        <span className="font-bold">{t.share.reasonLabel}: </span>
                        {card.transfer.reason}
                      </p>
                      <p className="text-[1rem] text-[#0B2E22] break-words">
                        <span className="font-bold">
                          {t.notifications.whatTheySeeLabel}:{" "}
                        </span>
                        {t.notifications.whatTheySeeValue}
                      </p>
                      {card.transfer.has_summary && (
                        <p className="text-[0.95rem] font-bold text-[#17724B]">
                          {t.notifications.summaryReadyNote}
                        </p>
                      )}
                      <p className="text-[0.9rem] text-[#1B4838]">
                        {t.notifications.expiresNote.replace(
                          "{date}",
                          formatDate(card.transfer.expires_at)
                        )}
                      </p>
                    </div>

                    {!isOpen ? (
                      <ConsentButtons
                        onAllow={() => {
                          setActiveKey(key);
                          setPassword("");
                          setPasswordError(null);
                          setErrorMsg(null);
                        }}
                        onDeny={() => void handleTransferDecision(card, "denied")}
                        disabled={busyKey === key}
                      />
                    ) : (
                      <div className="rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 sm:p-5 space-y-5">
                        <FormField
                          id={`dur-${key}`}
                          label={t.notifications.durationQuestion}
                        >
                          <select
                            id={`dur-${key}`}
                            value={duration}
                            onChange={(e) => setDuration(e.target.value as DurationOption)}
                            className={selectClasses}
                          >
                            <option value="1d">{t.share.durationToday}</option>
                            <option value="7d">{t.share.durationWeek}</option>
                            <option value="30d">{t.share.durationMonth}</option>
                            <option value="until_stop">{t.share.durationUntilStop}</option>
                          </select>
                        </FormField>

                        <FormField
                          id={`pass-${key}`}
                          label={t.share.passwordLabel}
                          required
                          error={passwordError}
                        >
                          <Input
                            id={`pass-${key}`}
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setPasswordError(null);
                            }}
                            placeholder={t.share.passwordPlaceholder}
                          />
                        </FormField>

                        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                          <BigButton
                            type="button"
                            disabled={busyKey === key || !password}
                            onClick={() => void handleTransferDecision(card, "approved")}
                          >
                            <Lock aria-hidden="true" />
                            <span>{t.common.yesAllow}</span>
                          </BigButton>
                          <BigButton
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setActiveKey(null);
                              setPassword("");
                              setPasswordError(null);
                            }}
                          >
                            <X aria-hidden="true" />
                            <span>{t.common.cancel}</span>
                          </BigButton>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {/* Regular access request cards */}
            {pendingAccesses.map((card) => {
              const key = `access-${card.request.id}`;
              const isOpen = activeKey === key;
              const isNurse = card.request.requester_role === "nurse";
              const prompt = (
                isNurse ? t.share.clinicRequestPrompt : t.share.requestPrompt
              )
                .replace("{name}", card.request.requester_name || "Doctor")
                .replace("{hospital}", card.request.hospital_name || t.nav.clinic);

              return (
                <Card key={key} className="border-2 border-[#17724B]">
                  <CardContent className="p-5 sm:p-6 space-y-5">
                    {card.isDelegate && (
                      <div className="flex items-start gap-3 rounded-xl border-2 border-[#E7B673] bg-[#FFF4DF] p-4 text-[1rem] text-[#7A4405]">
                        <HeartHandshake className="size-6 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="font-bold break-words">
                            {t.notifications.delegateBannerTitle}
                          </p>
                          <p className="break-words">
                            {t.notifications.delegateBannerBody.replace(
                              "{patient}",
                              card.patient.full_name
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 min-w-0">
                      <p className="text-[0.95rem] font-bold text-[#17724B] break-words">
                        {card.patient.full_name} ({card.patient.universal_id})
                      </p>
                      <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                        {prompt}
                      </h3>
                      {card.request.reason && (
                        <p className="text-[1rem] text-[#0B2E22] break-words">
                          <span className="font-bold">{t.share.reasonLabel}: </span>
                          {card.request.reason}
                        </p>
                      )}
                      <p className="text-[1rem] text-[#0B2E22] break-words">
                        <span className="font-bold">
                          {t.notifications.whatTheySeeLabel}:{" "}
                        </span>
                        {isNurse
                          ? t.share.scopeSummaryLimited
                          : t.notifications.whatTheySeeValue}
                      </p>
                      <p className="text-[0.9rem] text-[#1B4838]">
                        {t.notifications.expiresNote.replace(
                          "{date}",
                          formatDate(card.request.expires_at)
                        )}
                      </p>
                    </div>

                    {!isOpen ? (
                      <ConsentButtons
                        onAllow={() => {
                          setActiveKey(key);
                          setPassword("");
                          setPasswordError(null);
                          setErrorMsg(null);
                        }}
                        onDeny={() => void handleAccessDecision(card, "denied")}
                        disabled={busyKey === key}
                      />
                    ) : (
                      <div className="rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 sm:p-5 space-y-5">
                        <FormField
                          id={`dur-${key}`}
                          label={t.notifications.durationQuestion}
                        >
                          <select
                            id={`dur-${key}`}
                            value={duration}
                            onChange={(e) => setDuration(e.target.value as DurationOption)}
                            className={selectClasses}
                          >
                            <option value="1d">{t.share.durationToday}</option>
                            <option value="7d">{t.share.durationWeek}</option>
                            <option value="30d">{t.share.durationMonth}</option>
                            <option value="until_stop">{t.share.durationUntilStop}</option>
                          </select>
                        </FormField>

                        <FormField
                          id={`pass-${key}`}
                          label={t.share.passwordLabel}
                          required
                          error={passwordError}
                        >
                          <Input
                            id={`pass-${key}`}
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              setPasswordError(null);
                            }}
                            placeholder={t.share.passwordPlaceholder}
                          />
                        </FormField>

                        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                          <BigButton
                            type="button"
                            disabled={busyKey === key || !password}
                            onClick={() => void handleAccessDecision(card, "approved")}
                          >
                            <Lock aria-hidden="true" />
                            <span>{t.common.yesAllow}</span>
                          </BigButton>
                          <BigButton
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setActiveKey(null);
                              setPassword("");
                              setPasswordError(null);
                            }}
                          >
                            <X aria-hidden="true" />
                            <span>{t.common.cancel}</span>
                          </BigButton>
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

      {/* 2. Notification history feed */}
      <section className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
          <h2 className="text-[1.35rem] sm:text-[1.5rem] font-bold text-[#0B2E22] break-words">
            {t.notifications.recentAlertsTitle}
          </h2>
          <BigButton asChild variant="outline">
            <Link to="/app/audit">
              <ShieldCheck aria-hidden="true" />
              <span>{t.audit.viewAuditLink}</span>
            </Link>
          </BigButton>
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="size-8 text-[#17724B]" aria-hidden="true" />}
            title={t.notifications.emptyTitle}
            description={t.notifications.emptyBody}
          />
        ) : (
          <div className="space-y-3">
            {notifications.map((notif) => {
              const isUnread = !notif.read_at;
              return (
                <Card
                  key={notif.id}
                  className={isUnread ? "border-2 border-[#17724B] bg-white" : undefined}
                >
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                      <CardTitle className="text-[1.1rem] text-[#0B2E22] break-words min-w-0">
                        {notif.title}
                      </CardTitle>
                      <div className="flex flex-wrap items-center gap-2 text-[0.9rem] text-[#1B4838]">
                        {isUnread && (
                          <span className="rounded-lg bg-[#D5EDE0] px-2.5 py-1 font-bold text-[#0B2E22]">
                            {t.notifications.unreadLabel}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="size-4 shrink-0" aria-hidden="true" />
                          <span>{formatDateTime(notif.created_at)}</span>
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-[1rem] text-[#1B4838] break-words">{notif.body}</p>
                    <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                      {notif.link && (
                        <BigButton asChild variant="outline">
                          <Link
                            to={notif.link}
                            onClick={() => {
                              if (isUnread) void handleMarkRead(notif.id);
                            }}
                          >
                            <Bell aria-hidden="true" />
                            <span>{t.notifications.openLink}</span>
                          </Link>
                        </BigButton>
                      )}
                      {isUnread && (
                        <BigButton
                          type="button"
                          variant="outline"
                          onClick={() => void handleMarkRead(notif.id)}
                        >
                          <Check aria-hidden="true" />
                          <span>{t.notifications.markRead}</span>
                        </BigButton>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
