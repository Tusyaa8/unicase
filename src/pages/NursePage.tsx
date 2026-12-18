import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  Ban,
  ClipboardCheck,
  Clock,
  FilePlus2,
  LogIn,
  QrCode,
  Search,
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
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  emitNotificationsUpdated,
  triggerNotificationEmail,
} from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import { extractHealthCardCode } from "@/src/lib/universal-id";
import type {
  AccessRequestRow,
  FindForRequestResult,
  NurseRow,
  PatientRow,
} from "@/src/types/database";

function VerifiedNurseWorkspace({ nurseRow }: { nurseRow: NurseRow }) {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sharedPatients, setSharedPatients] = useState<PatientRow[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AccessRequestRow[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Health Card lookup (zero PII before consent)
  const [query, setQuery] = useState("");
  const [lookupResult, setLookupResult] = useState<FindForRequestResult | null>(
    null
  );
  const [lookupNotFound, setLookupNotFound] = useState(false);
  const [searching, setSearching] = useState(false);

  // Request intake & vitals permission
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [requestReason, setRequestReason] = useState("");
  const [sendingRequest, setSendingRequest] = useState(false);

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

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLookupResult(null);
    setLookupNotFound(false);
    setShowRequestForm(false);
    setLoadError(null);

    const cardCode = extractHealthCardCode(query);
    if (!cardCode) {
      setLookupNotFound(true);
      return;
    }

    const alreadyShared = sharedPatients.find(
      (p) => p.universal_id.toUpperCase() === cardCode
    );
    if (alreadyShared) {
      navigate(`/nurse/patient/${alreadyShared.id}`);
      return;
    }

    setSearching(true);
    try {
      const { data, error } = await supabase.rpc("find_for_request", {
        input_universal_id: cardCode,
      });

      if (error || !Array.isArray(data) || data.length === 0) {
        setLookupNotFound(true);
        return;
      }

      const row = data[0] as FindForRequestResult;
      if (row.rate_limited) {
        setLoadError(t.doctor.rateLimitedMessage);
        return;
      }
      if (!row.card_exists || !row.patient_id) {
        setLookupNotFound(true);
        return;
      }

      setLookupResult(row);
    } finally {
      setSearching(false);
    }
  };

  const handleSendConsentRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !lookupResult?.patient_id) return;
    setSendingRequest(true);
    setLoadError(null);
    try {
      const { error } = await supabase.from("access_requests").insert({
        patient_id: lookupResult.patient_id,
        requester_user_id: user.id,
        requester_role: "nurse",
        hospital_id: nurseRow.hospital_id,
        reason: requestReason.trim() || null,
        scope_requested: {
          mode: "categories",
          categories: ["patient_card", "vitals", "allergy_record"],
          nurse_limited: true,
        },
        status: "pending",
      });

      if (error) {
        setLoadError(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: lookupResult.patient_id,
        action: "access_requested_by_nurse",
        details: { universal_id: lookupResult.universal_id },
      });

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "access_requested",
        patientId: lookupResult.patient_id,
      });

      showToast(t.nurse.requestSentMessage, "success");
      setLookupResult(null);
      setShowRequestForm(false);
      setRequestReason("");
      setQuery("");
      await loadNurseData();
    } finally {
      setSendingRequest(false);
    }
  };

  return (
    <PageContainer className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.nurse.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {nurseRow.hospitals?.name ? `${nurseRow.hospitals.name} · ` : ""}
            {t.nurse.subtitle}
          </p>
        </div>

        <BigButton asChild variant="outline" className="shrink-0">
          <Link to="/scan">
            <QrCode aria-hidden="true" />
            <span>{t.nurse.scanQrButton}</span>
          </Link>
        </BigButton>
      </div>

      {/* Explicit Nurse Scope & No-Prescribing Rule */}
      <div className="rounded-2xl border-2 border-[#17724B] bg-[#D5EDE0] px-5 py-4 space-y-2 text-[#0B2E22] min-w-0">
        <p className="text-[1rem] font-bold break-words">
          {t.nurse.limitedScopeNote}
        </p>
        <p className="flex items-start gap-2 text-[0.95rem] font-bold text-[#B5301B]">
          <Ban className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="min-w-0 break-words">{t.nurse.noPrescribeRule}</span>
        </p>
      </div>

      {/* Health Card lookup + Scan QR */}
      <InfoCard>
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <FormField id="nurse-patient-search" label={t.nurse.searchLabel}>
            <Input
              id="nurse-patient-search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value.toUpperCase());
                setLookupNotFound(false);
              }}
              placeholder={t.nurse.searchPlaceholder}
              className="font-mono uppercase tracking-wider"
            />
          </FormField>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
            <BigButton
              type="submit"
              variant={lookupResult ? "outline" : "default"}
              disabled={searching}
            >
              <Search aria-hidden="true" />
              <span>{t.nurse.searchButton}</span>
            </BigButton>
            <BigButton asChild variant="outline">
              <Link to="/scan">
                <QrCode aria-hidden="true" />
                <span>{t.nurse.scanQrButton}</span>
              </Link>
            </BigButton>
          </div>
        </form>
      </InfoCard>

      {loadError && <KindError title={t.common.needHelp} description={loadError} />}

      {/* Found Health Card (NO patient name or PII shown before approval) */}
      {lookupResult && (
        <InfoCard
          highlighted
          title={t.nurse.requestAccessTitle}
          description={t.doctor.cardExistsNoPiiNote}
          contentClassName="space-y-4"
        >
          <p className="font-mono text-[1.25rem] font-bold text-[#0B2E22] break-all">
            {lookupResult.universal_id}
          </p>

          {!showRequestForm ? (
            <BigButton type="button" onClick={() => setShowRequestForm(true)}>
              <Send aria-hidden="true" />
              <span>{t.nurse.askPermissionButton}</span>
            </BigButton>
          ) : (
            <form onSubmit={handleSendConsentRequest} className="space-y-4">
              <FormField
                id="nurse-req-reason"
                label={t.doctor.requestReasonLabel}
                optionalText={t.common.optional}
              >
                <Input
                  id="nurse-req-reason"
                  value={requestReason}
                  onChange={(e) => setRequestReason(e.target.value)}
                  placeholder={t.scan.requestReasonPlaceholder}
                />
              </FormField>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <BigButton type="submit" disabled={sendingRequest}>
                  <Send aria-hidden="true" />
                  <span>{t.doctor.sendRequestButton}</span>
                </BigButton>
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => setShowRequestForm(false)}
                >
                  <span>{t.common.cancel}</span>
                </BigButton>
              </div>
            </form>
          )}
        </InfoCard>
      )}

      {lookupNotFound && (
        <KindError
          title={t.doctor.noCardMatchTitle}
          description={t.doctor.noCardMatchBody}
        />
      )}

      {pendingRequests.length > 0 && (
        <section className="space-y-3 min-w-0">
          <div className="flex items-center gap-2.5">
            <Clock className="size-5 shrink-0 text-[#7A4406]" aria-hidden="true" />
            <h2 className="text-[1.25rem] font-bold text-[#0B2E22]">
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

      <section className="space-y-4 min-w-0">
        <h2 className="text-[1.4rem] sm:text-[1.5rem] font-bold text-[#0B2E22]">
          {t.nurse.sharedQueueTitle}
        </h2>

        {loading ? (
          <InfoCard>
            <p className="py-2 text-center text-[1rem] text-[#1B4838]">
              {t.common.loading}
            </p>
          </InfoCard>
        ) : sharedPatients.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
            title={t.nurse.sharedQueueEmptyTitle}
            description={t.nurse.sharedQueueEmptyBody}
            action={
              <BigButton asChild variant="outline">
                <Link to="/scan">
                  <QrCode aria-hidden="true" />
                  <span>{t.nurse.scanQrButton}</span>
                </Link>
              </BigButton>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sharedPatients.map((patient) => (
              <InfoCard
                key={patient.id}
                contentClassName="flex flex-col justify-between gap-4 h-full"
              >
                <div className="space-y-2 min-w-0">
                  <span className="inline-flex rounded-xl bg-[#FDF3E3] border-2 border-[#E7B673] px-3 py-1 text-[0.85rem] font-bold text-[#7A4406]">
                    {t.nurse.waitingLabel}
                  </span>
                  <p className="text-[0.9rem] font-bold text-[#17724B] tabular-nums break-all">
                    {patient.universal_id}
                  </p>
                  <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                    {patient.full_name}
                  </h3>
                  <p className="text-[0.95rem] text-[#1B4838] break-words">
                    {patient.blood_group
                      ? `${t.healthCard.bloodGroupLabel}: ${patient.blood_group}`
                      : patient.dob}
                  </p>
                </div>

                <BigButton asChild variant="outline" className="sm:w-full">
                  <Link to={`/nurse/patient/${patient.id}`}>
                    <Activity aria-hidden="true" />
                    <span>{t.nurse.openPatientButton}</span>
                  </Link>
                </BigButton>
              </InfoCard>
            ))}
          </div>
        )}
      </section>
    </PageContainer>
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
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
            {t.nurse.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838]">{t.nurse.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loading) {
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

  return (
    <MfaGate>
      <VerifiedNurseWorkspace nurseRow={nurseRow} />
    </MfaGate>
  );
}
