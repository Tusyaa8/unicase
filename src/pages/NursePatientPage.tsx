import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  Lock,
  LogIn,
  Send,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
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
  const navigate = useNavigate();

  const [patient, setPatient] = useState<PatientRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAskForm, setShowAskForm] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checkAccessAndLoad = useCallback(async () => {
    if (!supabase || !user || !patientId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      // RLS patients_select_consented_care_team enforces has_active_grant(id, 'patient_card')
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

      setSentNotice(true);
      setShowAskForm(false);
      setReason("");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <Button asChild variant="outline">
          <Link to="/nurse">
            <ArrowLeft aria-hidden="true" />
            <span>{t.nurse.backToDesk}</span>
          </Link>
        </Button>

        {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

        {sentNotice && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
          >
            <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
            <span>{t.nurse.requestSentMessage}</span>
          </div>
        )}

        <Card className="border-2 border-[#B8DEC9]">
          <CardHeader>
            <div className="mb-2 flex size-14 items-center justify-center rounded-2xl bg-[#EAF6EF]">
              <Lock className="size-7 text-[#1F8A5B]" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">
              {t.clinicalChart.noPermissionTitle}
            </CardTitle>
            <p className="text-lg text-[#2A5C4A]">
              {t.clinicalChart.noPermissionBody}
            </p>
            <p className="text-sm font-semibold text-[#1F8A5B]">
              {t.nurse.limitedScopeNote}
            </p>
          </CardHeader>
          <CardContent>
            {!showAskForm ? (
              <Button
                type="button"
                size="lg"
                onClick={() => setShowAskForm(true)}
              >
                <Send aria-hidden="true" />
                <span>{t.nurse.askPermissionButton}</span>
              </Button>
            ) : (
              <form onSubmit={handleAskPermission} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="nurse-route-ask-reason">
                    {t.doctor.requestReasonLabel}
                  </Label>
                  <Input
                    id="nurse-route-ask-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t.scan.requestReasonPlaceholder}
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" size="lg" disabled={sending}>
                    <Send aria-hidden="true" />
                    <span>{t.doctor.sendRequestButton}</span>
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => setShowAskForm(false)}
                  >
                    <span>{t.common.cancel}</span>
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <NursePatientWorkspace
        patient={patient}
        nurseName={nurseRow.full_name}
        hospitalName={nurseRow.hospitals?.name ?? null}
        onBack={() => navigate("/nurse")}
      />
    </div>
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
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.nurse.title}</h1>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || checkingRole) {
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
          icon={<ClipboardCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.nurse.notNurseTitle}
          description={t.nurse.notNurseBody}
          action={
            <Button asChild size="lg">
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="secondary">
              <Link to="/nurse/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.nurse.applyActionLink}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!nurseRow) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<ClipboardCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.nurse.notNurseTitle}
          description={t.nurse.notNurseBody}
          action={
            <Button asChild size="lg">
              <Link to="/nurse/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.nurse.applyActionLink}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (nurseRow.status === "pending") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.nurse.title}</h1>
        <WaitingStatus message={t.nurse.pendingBody} />
      </div>
    );
  }

  if (nurseRow.status === "rejected") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.nurse.title}</h1>
        <AllergyWarning
          message={`${t.doctor.rejectedTitle}${nurseRow.rejection_reason ? ` — ${t.doctor.rejectedReasonLabel}: ${nurseRow.rejection_reason}` : ""}`}
        />
        <Button asChild size="lg">
          <Link to="/nurse/apply">
            <FilePlus2 aria-hidden="true" />
            <span>{t.nurse.applyActionLink}</span>
          </Link>
        </Button>
      </div>
    );
  }

  if (nurseRow.status === "suspended") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.nurse.title}</h1>
        <AllergyWarning
          message={`${t.doctor.suspendedTitle} — ${t.doctor.suspendedBody}`}
        />
      </div>
    );
  }

  if (!id) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<Lock className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.clinicalChart.noPermissionTitle}
          description={t.clinicalChart.noPermissionBody}
        />
      </div>
    );
  }

  return (
    <MfaGate>
      <NursePatientChartGate patientId={id} nurseRow={nurseRow} />
    </MfaGate>
  );
}
