import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardCheck,
  FilePlus2,
  Lock,
  LogIn,
  Send,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { useToast } from "@/src/components/ui/toast";
import { MfaGate } from "@/src/components/security/MfaGate";
import { NursePatientWorkspace } from "@/src/components/care/NursePatientWorkspace";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  emitNotificationsUpdated,
  triggerNotificationEmail,
} from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import type { NurseRow, PatientRow } from "@/src/types/database";

function NursePatientChartGate({
  patientId,
  nurseRow,
}: {
  patientId: string;
  nurseRow: NurseRow;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<PatientRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAskForm, setShowAskForm] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checkAccessAndLoad = useCallback(async () => {
    if (!supabase || !user || !patientId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from("patients")
        .select("*, hospitals:primary_hospital_id(name, city)")
        .eq("id", patientId)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        setPatient(null);
        return;
      }

      setPatient(data as PatientRow);
    } finally {
      setLoading(false);
    }
  }, [patientId, user]);

  useEffect(() => {
    void checkAccessAndLoad();
  }, [checkAccessAndLoad]);

  const handleAskPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !patientId) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.from("access_requests").insert({
        patient_id: patientId,
        requester_user_id: user.id,
        requester_role: "nurse",
        hospital_id: nurseRow.hospital_id ?? null,
        reason: reason.trim() || null,
        scope_requested: {
          mode: "categories",
          categories: ["patient_card", "vitals", "allergy_record"],
          nurse_limited: true,
        },
        status: "pending",
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: patientId,
        action: "access_requested_by_nurse",
        details: { via: "nurse_patient_route" },
      });

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "access_requested",
        patientId,
      });

      showToast(t.nurse.requestSentMessage, "success");
      setShowAskForm(false);
      setReason("");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <PageContainer maxWidth="narrow">
        <InfoCard>
          <p className="py-4 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </p>
        </InfoCard>
      </PageContainer>
    );
  }

  if (!patient) {
    return (
      <PageContainer maxWidth="narrow">
        <div>
          <BigButton asChild variant="outline">
            <Link to="/nurse">
              <ArrowLeft aria-hidden="true" />
              <span>{t.nurse.backToDesk}</span>
            </Link>
          </BigButton>
        </div>

        {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

        <InfoCard
          highlighted
          icon={<Lock className="size-6 shrink-0 text-[#17724B]" aria-hidden="true" />}
          title={t.clinicalChart.noPermissionTitle}
          description={t.clinicalChart.noPermissionBody}
          contentClassName="space-y-4"
        >
          <p className="text-[0.95rem] font-semibold text-[#17724B]">
            {t.nurse.limitedScopeNote}
          </p>

          {!showAskForm ? (
            <BigButton type="button" onClick={() => setShowAskForm(true)}>
              <Send aria-hidden="true" />
              <span>{t.nurse.askPermissionButton}</span>
            </BigButton>
          ) : (
            <form onSubmit={handleAskPermission} className="space-y-4">
              <FormField
                id="nurse-route-ask-reason"
                label={t.doctor.requestReasonLabel}
                optionalText={t.common.optional}
              >
                <Input
                  id="nurse-route-ask-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={t.scan.requestReasonPlaceholder}
                />
              </FormField>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <BigButton type="submit" disabled={sending}>
                  <Send aria-hidden="true" />
                  <span>{t.doctor.sendRequestButton}</span>
                </BigButton>
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => setShowAskForm(false)}
                >
                  <span>{t.common.cancel}</span>
                </BigButton>
              </div>
            </form>
          )}
        </InfoCard>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <NursePatientWorkspace
        patient={patient}
        nurseName={nurseRow.full_name}
        hospitalName={nurseRow.hospitals?.name ?? null}
        onBack={() => navigate("/nurse")}
      />
    </PageContainer>
  );
}

export function NursePatientPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { isConfigured, user, loading: authLoading } = useAuth();

  const [nurseRow, setNurseRow] = useState<NurseRow | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);

  useEffect(() => {
    if (!isConfigured || !user || !supabase) {
      setNurseRow(null);
      return;
    }

    let cancelled = false;
    const loadNurse = async () => {
      setCheckingRole(true);
      try {
        const { data } = await supabase!
          .from("nurses")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!cancelled) {
          setNurseRow((data as NurseRow | null) ?? null);
        }
      } finally {
        if (!cancelled) setCheckingRole(false);
      }
    };

    void loadNurse();
    return () => {
      cancelled = true;
    };
  }, [isConfigured, user]);

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.nurse.title}
        </h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || checkingRole) {
    return (
      <PageContainer maxWidth="narrow">
        <InfoCard>
          <p className="py-4 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </p>
        </InfoCard>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<ClipboardCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.nurse.notNurseTitle}
          description={t.nurse.notNurseBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=nurse">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/nurse/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.nurse.applyActionLink}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!nurseRow) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<ClipboardCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.nurse.notNurseTitle}
          description={t.nurse.notNurseBody}
          action={
            <BigButton asChild>
              <Link to="/nurse/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.nurse.applyActionLink}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (nurseRow.status === "pending") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.nurse.title}
        </h1>
        <WaitingStatus message={t.nurse.pendingBody} />
      </PageContainer>
    );
  }

  if (nurseRow.status === "rejected") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.nurse.title}
        </h1>
        <AllergyWarning
          message={`${t.doctor.rejectedTitle}${nurseRow.rejection_reason ? ` — ${t.doctor.rejectedReasonLabel}: ${nurseRow.rejection_reason}` : ""}`}
        />
        <BigButton asChild>
          <Link to="/nurse/apply">
            <FilePlus2 aria-hidden="true" />
            <span>{t.nurse.applyActionLink}</span>
          </Link>
        </BigButton>
      </PageContainer>
    );
  }

  if (nurseRow.status === "suspended") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.nurse.title}
        </h1>
        <AllergyWarning
          message={`${t.doctor.suspendedTitle} — ${t.doctor.suspendedBody}`}
        />
      </PageContainer>
    );
  }

  if (!id) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Lock className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.clinicalChart.noPermissionTitle}
          description={t.clinicalChart.noPermissionBody}
        />
      </PageContainer>
    );
  }

  return (
    <MfaGate>
      <NursePatientChartGate patientId={id} nurseRow={nurseRow} />
    </MfaGate>
  );
}
