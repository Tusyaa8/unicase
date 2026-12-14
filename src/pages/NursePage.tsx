import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ClipboardCheck,
  Clock,
  FilePlus2,
  LogIn,
  QrCode,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { MfaGate } from "@/src/components/security/MfaGate";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type {
  AccessRequestRow,
  NurseRow,
  PatientRow,
} from "@/src/types/database";

function VerifiedNurseWorkspace({ nurseRow }: { nurseRow: NurseRow }) {
  const { t, language } = useTranslation();
  const { user } = useAuth();

  const [sharedPatients, setSharedPatients] = useState<PatientRow[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AccessRequestRow[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadNurseData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [patientsRes, reqsRes] = await Promise.all([
        supabase
          .from("patients")
          .select("*, hospitals:primary_hospital_id(name, city)")
          .eq("is_active", true)
          .order("full_name"),
        supabase
          .from("access_requests")
          .select("*")
          .eq("requester_user_id", user.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false }),
      ]);

      if (!patientsRes.error) {
        setSharedPatients((patientsRes.data as PatientRow[]) ?? []);
      }
      if (!reqsRes.error) {
        setPendingRequests((reqsRes.data as AccessRequestRow[]) ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadNurseData();
  }, [loadNurseData]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.nurse.title}</h1>
          <p className="text-lg text-[#2A5C4A]">
            {nurseRow.hospitals?.name ? `${nurseRow.hospitals.name} · ` : ""}
            {t.nurse.subtitle}
          </p>
          <p className="text-sm font-semibold text-[#1F8A5B]">
            {t.nurse.limitedScopeNote}
          </p>
        </div>

        <Button asChild size="lg">
          <Link to="/scan">
            <QrCode aria-hidden="true" />
            <span>{t.nurse.scanQrButton}</span>
          </Link>
        </Button>
      </div>

      {loadError && <KindError title={t.common.needHelp} description={loadError} />}

      {pendingRequests.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Clock className="size-5 text-[#8A4F08]" aria-hidden="true" />
            <h2 className="text-xl font-bold text-[#0F3D2E]">
              {t.doctor.pendingRequestsTitle} ({pendingRequests.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingRequests.map((req) => (
              <WaitingStatus
                key={req.id}
                message={[
                  t.doctor.pendingRequestItem,
                  req.reason,
                  new Date(req.created_at).toLocaleDateString(
                    language === "ta" ? "ta-IN" : "en-IN"
                  ),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-[#0F3D2E]">
          {t.nurse.sharedQueueTitle}
        </h2>

        {loading ? (
          <Card>
            <CardContent className="p-6 text-center text-lg text-[#2A5C4A]">
              {t.common.loading}
            </CardContent>
          </Card>
        ) : sharedPatients.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
            title={t.nurse.sharedQueueEmptyTitle}
            description={t.nurse.sharedQueueEmptyBody}
            action={
              <Button asChild size="lg">
                <Link to="/scan">
                  <QrCode aria-hidden="true" />
                  <span>{t.nurse.scanQrButton}</span>
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sharedPatients.map((patient) => (
              <Card key={patient.id}>
                <CardContent className="p-6 flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-2">
                    <span className="inline-flex rounded-lg bg-[#FDF3E3] border border-[#E7B673] px-3 py-1 text-xs font-semibold text-[#8A4F08]">
                      {t.nurse.waitingLabel}
                    </span>
                    <p className="text-sm font-semibold text-[#1F8A5B] tabular-nums">
                      {patient.universal_id}
                    </p>
                    <h3 className="text-xl font-bold text-[#0F3D2E]">
                      {patient.full_name}
                    </h3>
                    <p className="text-base text-[#2A5C4A]">
                      {patient.blood_group
                        ? `${t.healthCard.bloodGroupLabel}: ${patient.blood_group}`
                        : patient.dob}
                    </p>
                  </div>

                  <Button asChild size="lg">
                    <Link to={`/doctor/patient/${patient.id}`}>
                      <Stethoscope aria-hidden="true" />
                      <span>{t.nurse.openPatientButton}</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function NursePage() {
  const { t } = useTranslation();
  const { isConfigured, user, loading: authLoading } = useAuth();

  const [nurseRow, setNurseRow] = useState<NurseRow | null>(null);
  const [loading, setLoading] = useState(false);

  const loadNurseRow = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from("nurses")
        .select("*, hospitals:hospital_id(name, city)")
        .eq("user_id", user.id)
        .maybeSingle();

      setNurseRow((data as NurseRow | null) ?? null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isConfigured && user) {
      void loadNurseRow();
    } else {
      setNurseRow(null);
    }
  }, [isConfigured, user, loadNurseRow]);

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.nurse.title}</h1>
          <p className="text-lg text-[#2A5C4A]">{t.nurse.subtitle}</p>
        </div>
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

  return (
    <MfaGate>
      <VerifiedNurseWorkspace nurseRow={nurseRow} />
    </MfaGate>
  );
}
