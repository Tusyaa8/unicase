import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  LogIn,
  Send,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { MfaGate } from "@/src/components/security/MfaGate";
import { SharedPatientView } from "@/src/components/care/SharedPatientView";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { DoctorRow, NurseRow, PatientRow } from "@/src/types/database";

function DoctorPatientChartGate({
  patientId,
  doctorRow,
  nurseRow,
}: {
  patientId: string;
  doctorRow: DoctorRow | null;
  nurseRow: NurseRow | null;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const isNurse = Boolean(nurseRow && !doctorRow);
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
      // RLS patients_select_consented_care_team uses has_active_grant(id, 'patient_card')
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
  }, [user, patientId]);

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
        requester_role: isNurse ? "nurse" : "doctor",
        hospital_id: isNurse
          ? nurseRow?.hospital_id ?? null
          : doctorRow?.hospital_id ?? null,
        reason: reason.trim() || null,
        scope_requested: isNurse
          ? {
              mode: "categories",
              categories: ["patient_card", "vitals", "allergy_record"],
              nurse_limited: true,
            }
          : { mode: "all", categories: [], nurse_limited: false },
        status: "pending",
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: patientId,
        action: isNurse
          ? "access_requested_by_nurse_scan"
          : "access_requested_by_doctor",
        details: { via: "patient_route" },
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
          <Link to={isNurse ? "/nurse" : "/doctor"}>
            <ArrowLeft aria-hidden="true" />
            <span>{isNurse ? t.nurse.title : t.doctor.backToList}</span>
          </Link>
        </Button>

        {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

        {sentNotice && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
          >
            <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
            <span>{t.clinicalChart.requestSentNotice}</span>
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
          </CardHeader>
          <CardContent>
            {!showAskForm ? (
              <Button
                type="button"
                size="lg"
                onClick={() => setShowAskForm(true)}
              >
                <Send aria-hidden="true" />
                <span>{t.clinicalChart.askPermissionButton}</span>
              </Button>
            ) : (
              <form onSubmit={handleAskPermission} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="route-ask-reason">
                    {t.doctor.requestReasonLabel}
                  </Label>
                  <Input
                    id="route-ask-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t.doctor.requestReasonPlaceholder}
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10">
      <SharedPatientView
        patient={patient}
        isNurse={isNurse}
        doctorDisplayName={doctorRow?.display_name ?? nurseRow?.full_name}
        hospitalId={doctorRow?.hospital_id ?? nurseRow?.hospital_id ?? null}
        onBack={() => navigate(isNurse ? "/nurse" : "/doctor")}
        backLabel={isNurse ? t.nurse.title : t.doctor.backToList}
      />
    </div>
  );
}

export function DoctorPatientPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { isConfigured, user, loading: authLoading } = useAuth();

  const [doctorRow, setDoctorRow] = useState<DoctorRow | null>(null);
  const [nurseRow, setNurseRow] = useState<NurseRow | null>(null);
  const [checkingRole, setCheckingRole] = useState(false);

  useEffect(() => {
    if (!isConfigured || !user || !supabase) {
      setDoctorRow(null);
      setNurseRow(null);
      return;
    }

    let cancelled = false;
    const loadCareTeam = async () => {
      setCheckingRole(true);
      try {
        const [docRes, nurseRes] = await Promise.all([
          supabase!
            .from("doctors")
            .select("*, hospitals:hospital_id(name, city)")
            .eq("user_id", user.id)
            .eq("status", "verified")
            .maybeSingle(),
          supabase!
            .from("nurses")
            .select("*, hospitals:hospital_id(name, city)")
            .eq("user_id", user.id)
            .eq("status", "verified")
            .maybeSingle(),
        ]);

        if (!cancelled) {
          setDoctorRow((docRes.data as DoctorRow | null) ?? null);
          setNurseRow((nurseRes.data as NurseRow | null) ?? null);
        }
      } finally {
        if (!cancelled) setCheckingRole(false);
      }
    };

    void loadCareTeam();
    return () => {
      cancelled = true;
    };
  }, [isConfigured, user]);

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.doctor.title}</h1>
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
          icon={<Stethoscope className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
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

  if (!doctorRow && !nurseRow) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<Lock className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.clinicalChart.noPermissionTitle}
          description={t.scan.notAuthorizedBody}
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

  if (nurseRow && !doctorRow) {
    return <Navigate to={`/nurse/patient/${id}`} replace />;
  }

  return (
    <MfaGate>
      <DoctorPatientChartGate
        patientId={id}
        doctorRow={doctorRow}
        nurseRow={nurseRow}
      />
    </MfaGate>
  );
}
