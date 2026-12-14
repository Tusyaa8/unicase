import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightLeft,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Lock,
  LogIn,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { ConsentButtons } from "@/src/components/ui/consent-buttons";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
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

export function PatientNotificationsPage() {
  const { t, language } = useTranslation();
  const { isConfigured, user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [pendingTransfers, setPendingTransfers] = useState<PendingTransferCardData[]>([]);
  const [pendingAccesses, setPendingAccesses] = useState<PendingAccessCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Active approval confirmation panel state
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [duration, setDuration] = useState<DurationOption>("7d");
  const [password, setPassword] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const client = supabase;
    if (!client || !user) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      // Read-time expiry check on pending requests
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
      for (const req of ((accessRes.data as AccessRequestRow[]) ?? [])) {
        if (new Date(req.expires_at).getTime() <= nowMs) continue;
        const patient = patientMap.get(req.patient_id);
        if (!patient) continue;
        const isOwner = patient.owner_user_id === user.id || patient.guardian_user_id === user.id;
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
          const isOwner = patient.owner_user_id === user.id || patient.guardian_user_id === user.id;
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
    setFeedback(null);
    setBusyKey(key);

    try {
      if (decision === "approved") {
        const ok = await verifyPassword(password, card.patient.id);
        if (!ok) {
          setErrorMsg(t.share.passwordWrong);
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
      setFeedback(
        decision === "approved"
          ? t.notifications.approvedNotice
          : t.notifications.deniedNotice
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
    setFeedback(null);
    setBusyKey(key);

    try {
      if (decision === "approved") {
        const ok = await verifyPassword(password, card.patient.id);
        if (!ok) {
          setErrorMsg(t.share.passwordWrong);
          return;
        }
      }

      const scope =
        card.request.requester_role === "nurse"
          ? { mode: "categories", categories: ["vitals", "allergy_record"], nurse_limited: true }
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
      setFeedback(
        decision === "approved"
          ? t.notifications.approvedNotice
          : t.notifications.deniedNotice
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
        { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }
      );
    } catch {
      return iso.slice(0, 16);
    }
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.notifications.pageTitle}</h1>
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
          icon={<Bell className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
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

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.notifications.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.notifications.pageSubtitle}</p>
        </div>

        {unreadCount > 0 && (
          <Button type="button" variant="outline" size="lg" onClick={() => void handleMarkAllRead()}>
            <Check aria-hidden="true" />
            <span>{t.notifications.markAllRead}</span>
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

      {/* 1. Plain-sentence pending transfer & sharing requests */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-[#0F3D2E]">
            {t.notifications.pendingDecisionsTitle}
          </h2>
          <p className="text-base text-[#2A5C4A]">
            {t.notifications.pendingDecisionsSubtitle}
          </p>
        </div>

        {pendingTransfers.length === 0 && pendingAccesses.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-base text-[#2A5C4A]">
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
                <Card key={key} className="border-2 border-[#1F8A5B]">
                  <CardContent className="p-6 space-y-5">
                    {card.isDelegate && (
                      <div className="flex items-start gap-3 rounded-xl border border-[#F0B45B] bg-[#FFF4DF] p-4 text-base text-[#8A4F08]">
                        <HeartHandshake className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-0.5">
                          <p className="font-bold">{t.notifications.delegateBannerTitle}</p>
                          <p>
                            {t.notifications.delegateBannerBody.replace(
                              "{patient}",
                              card.patient.full_name
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#1F8A5B]">
                        <ArrowRightLeft className="size-4" aria-hidden="true" />
                        <span>
                          {card.patient.full_name} ({card.patient.universal_id})
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-[#0F3D2E]">{prompt}</h3>
                      <p className="text-base text-[#2A5C4A]">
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
                      <p className="text-base text-[#0F3D2E]">
                        <span className="font-semibold">{t.share.reasonLabel}: </span>
                        {card.transfer.reason}
                      </p>
                      <p className="text-base text-[#0F3D2E]">
                        <span className="font-semibold">
                          {t.notifications.whatTheySeeLabel}:{" "}
                        </span>
                        {t.notifications.whatTheySeeValue}
                      </p>
                      {card.transfer.has_summary && (
                        <p className="text-sm font-semibold text-[#1F8A5B]">
                          {t.notifications.summaryReadyNote}
                        </p>
                      )}
                      <p className="text-sm text-[#2A5C4A]">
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
                          setErrorMsg(null);
                        }}
                        onDeny={() => void handleTransferDecision(card, "denied")}
                        disabled={busyKey === key}
                      />
                    ) : (
                      <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-5 space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor={`dur-${key}`}>
                            {t.notifications.durationQuestion}
                          </Label>
                          <select
                            id={`dur-${key}`}
                            value={duration}
                            onChange={(e) => setDuration(e.target.value as DurationOption)}
                            className="flex min-h-[52px] w-full max-w-sm rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
                          >
                            <option value="1d">{t.share.durationToday}</option>
                            <option value="7d">{t.share.durationWeek}</option>
                            <option value="30d">{t.share.durationMonth}</option>
                            <option value="until_stop">{t.share.durationUntilStop}</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`pass-${key}`}>{t.share.passwordLabel}</Label>
                          <Input
                            id={`pass-${key}`}
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={t.share.passwordPlaceholder}
                          />
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <Button
                            type="button"
                            size="lg"
                            disabled={busyKey === key || !password}
                            onClick={() => void handleTransferDecision(card, "approved")}
                          >
                            <Lock aria-hidden="true" />
                            <span>{t.common.yesAllow}</span>
                          </Button>
                          <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            onClick={() => {
                              setActiveKey(null);
                              setPassword("");
                            }}
                          >
                            {t.common.cancel}
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            {/* Regular access request cards (own or Emergency Helper) */}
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
                <Card key={key} className="border-2 border-[#1F8A5B]">
                  <CardContent className="p-6 space-y-5">
                    {card.isDelegate && (
                      <div className="flex items-start gap-3 rounded-xl border border-[#F0B45B] bg-[#FFF4DF] p-4 text-base text-[#8A4F08]">
                        <HeartHandshake className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="space-y-0.5">
                          <p className="font-bold">{t.notifications.delegateBannerTitle}</p>
                          <p>
                            {t.notifications.delegateBannerBody.replace(
                              "{patient}",
                              card.patient.full_name
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-[#1F8A5B]">
                        {card.patient.full_name} ({card.patient.universal_id})
                      </p>
                      <h3 className="text-xl font-bold text-[#0F3D2E]">{prompt}</h3>
                      {card.request.reason && (
                        <p className="text-base text-[#0F3D2E]">
                          <span className="font-semibold">{t.share.reasonLabel}: </span>
                          {card.request.reason}
                        </p>
                      )}
                      <p className="text-base text-[#0F3D2E]">
                        <span className="font-semibold">
                          {t.notifications.whatTheySeeLabel}:{" "}
                        </span>
                        {isNurse
                          ? t.share.scopeSummaryLimited
                          : t.notifications.whatTheySeeValue}
                      </p>
                      <p className="text-sm text-[#2A5C4A]">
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
                          setErrorMsg(null);
                        }}
                        onDeny={() => void handleAccessDecision(card, "denied")}
                        disabled={busyKey === key}
                      />
                    ) : (
                      <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-5 space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor={`dur-${key}`}>
                            {t.notifications.durationQuestion}
                          </Label>
                          <select
                            id={`dur-${key}`}
                            value={duration}
                            onChange={(e) => setDuration(e.target.value as DurationOption)}
                            className="flex min-h-[52px] w-full max-w-sm rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base text-[#0F3D2E]"
                          >
                            <option value="1d">{t.share.durationToday}</option>
                            <option value="7d">{t.share.durationWeek}</option>
                            <option value="30d">{t.share.durationMonth}</option>
                            <option value="until_stop">{t.share.durationUntilStop}</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor={`pass-${key}`}>{t.share.passwordLabel}</Label>
                          <Input
                            id={`pass-${key}`}
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={t.share.passwordPlaceholder}
                          />
                        </div>

                        <div className="flex flex-wrap gap-3">
                          <Button
                            type="button"
                            size="lg"
                            disabled={busyKey === key || !password}
                            onClick={() => void handleAccessDecision(card, "approved")}
                          >
                            <Lock aria-hidden="true" />
                            <span>{t.common.yesAllow}</span>
                          </Button>
                          <Button
                            type="button"
                            size="lg"
                            variant="outline"
                            onClick={() => {
                              setActiveKey(null);
                              setPassword("");
                            }}
                          >
                            {t.common.cancel}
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

      {/* 2. Notification history feed */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-[#0F3D2E]">
            {t.notifications.recentAlertsTitle}
          </h2>
          <Button asChild variant="outline">
            <Link to="/app/audit">
              <ShieldCheck aria-hidden="true" />
              <span>{t.audit.viewAuditLink}</span>
            </Link>
          </Button>
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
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
                  className={isUnread ? "border-2 border-[#1F8A5B] bg-white" : undefined}
                >
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-lg text-[#0F3D2E]">
                        {notif.title}
                      </CardTitle>
                      <div className="flex items-center gap-2 text-sm text-[#2A5C4A]">
                        {isUnread && (
                          <span className="rounded-lg bg-[#CFEBDD] px-2.5 py-1 font-bold text-[#0F3D2E]">
                            {t.notifications.unreadLabel}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-4" aria-hidden="true" />
                          {formatDateTime(notif.created_at)}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-base text-[#2A5C4A]">{notif.body}</p>
                    <div className="flex flex-wrap gap-3">
                      {notif.link && (
                        <Button asChild variant="secondary">
                          <Link
                            to={notif.link}
                            onClick={() => {
                              if (isUnread) void handleMarkRead(notif.id);
                            }}
                          >
                            <span>{t.notifications.openLink}</span>
                          </Link>
                        </Button>
                      )}
                      {isUnread && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void handleMarkRead(notif.id)}
                        >
                          <Check aria-hidden="true" />
                          <span>{t.notifications.markRead}</span>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
