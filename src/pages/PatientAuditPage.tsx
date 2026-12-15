import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  CreditCard,
  Eye,
  HeartHandshake,
  LogIn,
  ShieldCheck,
  ShieldOff,
  UserPlus,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type {
  AccessGrantRow,
  PatientAuditFeedRow,
} from "@/src/types/database";

export function PatientAuditPage() {
  const { t, language } = useTranslation();
  const { showToast } = useToast();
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
  const [confirmGrant, setConfirmGrant] = useState<AccessGrantRow | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const handleStopSharingConfirmed = async () => {
    if (!supabase || !user || !activePatient || !confirmGrant) return;
    const grant = confirmGrant;
    setBusyGrantId(grant.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase
        .from("access_grants")
        .update({ status: "revoked" })
        .eq("id", grant.id);

      if (error) {
        setErrorMsg(t.share.errorAction);
        showToast(t.share.errorAction, "error");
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

      setConfirmGrant(null);
      showToast(t.share.sharingStopped, "success");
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
      <PageContainer>
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.audit.pageTitle}
        </h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingPatients) {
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
          icon={<ShieldCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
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

  if (!activePatient) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <BigButton asChild>
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
        <BigButton asChild variant="outline">
          <Link to="/app?tab=share">
            <ArrowLeft aria-hidden="true" />
            <span>{t.share.pageTitle}</span>
          </Link>
        </BigButton>
      </div>

      {patients.length > 1 && (
        <FormField id="audit-patient-select" label={t.healthCard.selectCardLabel}>
          <select
            id="audit-patient-select"
            value={activePatient.id}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="flex min-h-[56px] w-full rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] font-semibold text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </FormField>
      )}

      <div className="space-y-2 min-w-0">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.audit.pageTitle}
        </h1>
        <p className="text-[1rem] text-[#1B4838] break-words">
          {t.audit.pageSubtitle}
        </p>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {/* Quick Stop sharing shortcut for active grants */}
      {activeGrants.length > 0 && (
        <InfoCard
          highlighted
          title={t.share.activeTitle}
          icon={<ShieldCheck className="size-6 text-[#17724B]" aria-hidden="true" />}
        >
          <div className="space-y-3">
            {activeGrants.map((grant) => (
              <div
                key={grant.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 min-w-0"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <p className="text-[1.05rem] font-bold text-[#0B2E22] break-words">
                    {grant.grantee_name || "Doctor"}
                  </p>
                  {grant.hospital_name && (
                    <p className="text-[0.95rem] text-[#1B4838] break-words">
                      {grant.hospital_name}
                    </p>
                  )}
                  {grant.granted_via_emergency_helper && (
                    <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7B673] bg-[#FFF4DF] px-2.5 py-1 text-[0.85rem] font-bold text-[#7A4405]">
                      <HeartHandshake className="size-4 shrink-0" aria-hidden="true" />
                      <span>{t.audit.emergencyHelperTag}</span>
                    </p>
                  )}
                </div>
                <BigButton
                  type="button"
                  variant="coral"
                  disabled={busyGrantId === grant.id}
                  onClick={() => setConfirmGrant(grant)}
                >
                  <ShieldOff aria-hidden="true" />
                  <span>{t.audit.stopSharingShortcut}</span>
                </BigButton>
              </div>
            ))}
          </div>
        </InfoCard>
      )}

      {/* Plain-language audit trail */}
      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Eye className="size-8 text-[#17724B]" aria-hidden="true" />}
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
                className={isHelperDelegate ? "border-2 border-[#E7B673]" : undefined}
              >
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl ${
                        isHelperDelegate
                          ? "bg-[#FFF4DF] text-[#7A4405]"
                          : "bg-[#D5EDE0] text-[#0B2E22]"
                      }`}
                    >
                      {isHelperDelegate ? (
                        <HeartHandshake className="size-5 text-[#7A4405]" aria-hidden="true" />
                      ) : (
                        <Clock className="size-5 text-[#17724B]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="space-y-1.5 min-w-0 flex-1">
                      {isHelperDelegate && (
                        <p className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7B673] bg-[#FFF4DF] px-2.5 py-1 text-[0.85rem] font-bold text-[#7A4405]">
                          <HeartHandshake className="size-4 shrink-0" aria-hidden="true" />
                          <span>{t.audit.emergencyHelperTag}</span>
                        </p>
                      )}
                      <p className="text-[1rem] font-semibold text-[#0B2E22] leading-snug break-words">
                        {formatPlainSentence(entry)}
                      </p>
                      {entry.ip && (
                        <p className="text-[0.9rem] text-[#1B4838] font-mono break-all">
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

      <ConfirmDialog
        open={Boolean(confirmGrant)}
        description={t.confirmDialog.stopSharingBody.replace(
          "{name}",
          confirmGrant?.grantee_name || "Doctor"
        )}
        confirmLabel={t.audit.stopSharingShortcut}
        cancelLabel={t.common.cancel}
        busy={busyGrantId === confirmGrant?.id}
        onConfirm={() => void handleStopSharingConfirmed()}
        onCancel={() => setConfirmGrant(null)}
      />
    </PageContainer>
  );
}
