import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  HeartHandshake,
  LogIn,
  ShieldCheck,
  ShieldOff,
  UserPlus,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type {
  AccessGrantRow,
  PatientAuditFeedRow,
} from "@/src/types/database";

export function PatientAuditPage() {
  const { t, language } = useTranslation();
  const {
    isConfigured,
    user,
    authLoading,
    loading: loadingPatients,
    patients,
    activePatient,
    setSelectedPatientId,
  } = useActivePatient();

  const [entries, setEntries] = useState<PatientAuditFeedRow[]>([]);
  const [activeGrants, setActiveGrants] = useState<AccessGrantRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyGrantId, setBusyGrantId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAuditAndGrants = useCallback(async () => {
    if (!supabase || !user || !activePatient) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [auditRes, grantsRes] = await Promise.all([
        supabase.rpc("get_patient_audit_feed", {
          target_patient_id: activePatient.id,
        }),
        supabase
          .from("access_grants")
          .select("*")
          .eq("patient_id", activePatient.id)
          .eq("status", "active")
          .order("created_at", { ascending: false }),
      ]);

      if (auditRes.error) {
        setErrorMsg(t.share.errorLoad);
        return;
      }

      setEntries((auditRes.data as PatientAuditFeedRow[]) ?? []);
      const nowMs = Date.now();
      const validGrants = ((grantsRes.data as AccessGrantRow[]) ?? []).filter(
        (g) => !g.expires_at || new Date(g.expires_at).getTime() > nowMs
      );
      setActiveGrants(validGrants);
    } finally {
      setLoading(false);
    }
  }, [user, activePatient, t.share.errorLoad]);

  useEffect(() => {
    if (isConfigured && user && activePatient) {
      void loadAuditAndGrants();
    } else {
      setEntries([]);
      setActiveGrants([]);
    }
  }, [isConfigured, user, activePatient, loadAuditAndGrants]);

  const handleStopSharing = async (grant: AccessGrantRow) => {
    if (!supabase || !user || !activePatient) return;
    setBusyGrantId(grant.id);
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
        details: {
          grant_id: grant.id,
          grantee_user_id: grant.grantee_user_id,
          actor_name: grant.grantee_name ?? "Doctor",
        },
      });

      setFeedback(t.share.sharingStopped);
      await loadAuditAndGrants();
    } finally {
      setBusyGrantId(null);
    }
  };

  const formatTimestamp = (iso: string) => {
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
      return iso.slice(0, 16).replace("T", " ");
    }
  };

  const formatPlainSentence = (row: PatientAuditFeedRow): string => {
    const details = row.details ?? {};
    const actorFromDetails =
      typeof details.actor_name === "string" && details.actor_name
        ? details.actor_name
        : null;
    const actor = actorFromDetails || row.actor_name || "Care Team";
    const hospitalName =
      row.hospital_name ||
      (typeof details.hospital_name === "string" ? details.hospital_name : null);
    const hospital = hospitalName ? ` (${hospitalName})` : "";
    const time = formatTimestamp(row.created_at);
    const fileLabel =
      (typeof details.file_title === "string" && details.file_title) ||
      (typeof details.doctor_name === "string" && details.doctor_name) ||
      (typeof details.grantee_name === "string" && details.grantee_name) ||
      (typeof details.requester_name === "string" && details.requester_name) ||
      (typeof details.helper_name === "string" && details.helper_name) ||
      (typeof details.name === "string" && details.name) ||
      (typeof details.allergen === "string" && details.allergen) ||
      "";

    const actionMap = t.audit.actions as Record<string, string>;
    const template = actionMap[row.action] ?? t.audit.actions.defaultAction;

    return template
      .replace("{actor}", actor)
      .replace("{hospital}", hospital)
      .replace("{file}", fileLabel ? `"${fileLabel}"` : "")
      .replace("{time}", time)
      .replace("{raw}", row.action);
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.audit.pageTitle}</h1>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loadingPatients) {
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
          icon={<ShieldCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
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

  if (!activePatient) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline">
          <Link to="/app?tab=share">
            <ArrowLeft aria-hidden="true" />
            <span>{t.share.pageTitle}</span>
          </Link>
        </Button>

        {patients.length > 1 && (
          <div className="flex items-center gap-3">
            <Label htmlFor="audit-patient-select" className="mb-0">
              {t.healthCard.selectCardLabel}:
            </Label>
            <select
              id="audit-patient-select"
              value={activePatient.id}
              onChange={(e) => setSelectedPatientId(e.target.value)}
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
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">
          {t.audit.pageTitle}
        </h1>
        <p className="text-lg text-[#2A5C4A]">{t.audit.pageSubtitle}</p>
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

      {/* Quick Stop sharing shortcut for active grants */}
      {activeGrants.length > 0 && (
        <Card className="border-2 border-[#1F8A5B]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-[#1F8A5B]" aria-hidden="true" />
              <span>{t.share.activeTitle}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeGrants.map((grant) => (
              <div
                key={grant.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4"
              >
                <div className="space-y-1">
                  <p className="text-base font-bold text-[#0F3D2E]">
                    {grant.grantee_name || "Doctor"}
                  </p>
                  {grant.hospital_name && (
                    <p className="text-sm text-[#2A5C4A]">{grant.hospital_name}</p>
                  )}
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
                  disabled={busyGrantId === grant.id}
                  onClick={() => void handleStopSharing(grant)}
                >
                  <ShieldOff aria-hidden="true" />
                  <span>{t.audit.stopSharingShortcut}</span>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Plain-language audit trail */}
      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Eye className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.audit.emptyTitle}
          description={t.audit.emptyBody}
        />
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const isHelperDelegate =
              entry.details?.approved_via_emergency_helper === true ||
              entry.action.startsWith("emergency_helper_approved") ||
              entry.action.startsWith("emergency_helper_denied");
            return (
              <Card
                key={entry.id}
                className={isHelperDelegate ? "border-[#F0B45B]" : undefined}
              >
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-1 flex size-10 shrink-0 items-center justify-center rounded-xl ${
                        isHelperDelegate
                          ? "bg-[#FFF4DF] text-[#8A4F08]"
                          : "bg-[#CFEBDD] text-[#0F3D2E]"
                      }`}
                    >
                      {isHelperDelegate ? (
                        <HeartHandshake className="size-5 text-[#8A4F08]" aria-hidden="true" />
                      ) : (
                        <Clock className="size-5 text-[#1F8A5B]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="space-y-1">
                      {isHelperDelegate && (
                        <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B45B] bg-[#FFF4DF] px-2.5 py-1 text-xs font-bold text-[#8A4F08]">
                          <HeartHandshake className="size-3.5" aria-hidden="true" />
                          <span>{t.audit.emergencyHelperTag}</span>
                        </p>
                      )}
                      <p className="text-base font-semibold text-[#0F3D2E] leading-snug">
                        {formatPlainSentence(entry)}
                      </p>
                      {entry.ip && (
                        <p className="text-sm text-[#2A5C4A] font-mono">
                          {t.audit.ipLabel}: {entry.ip}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
