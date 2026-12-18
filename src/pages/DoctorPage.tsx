import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRightLeft,
  Clock,
  FilePlus2,
  LogIn,
  QrCode,
  Search,
  Send,
  Stethoscope,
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
import { TransferRequestPanel } from "@/src/components/care/TransferRequestPanel";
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
  DoctorRow,
  FindForRequestResult,
  PatientRow,
} from "@/src/types/database";

function VerifiedDoctorWorkspace({ doctorRow }: { doctorRow: DoctorRow }) {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [sharedPatients, setSharedPatients] = useState<PatientRow[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AccessRequestRow[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Search box & find_for_request
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [lookupResult, setLookupResult] = useState<FindForRequestResult | null>(
    null
  );
  const [lookupNotFound, setLookupNotFound] = useState(false);
  const [searching, setSearching] = useState(false);

  // Request permission / transfer form
  const [requestMode, setRequestMode] = useState<
    "none" | "consent" | "transfer"
  >("none");
  const [requestReason, setRequestReason] = useState("");
  const [sendingRequest, setSendingRequest] = useState(false);

  const loadPatientsAndRequests = useCallback(async () => {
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
    void loadPatientsAndRequests();
  }, [loadPatientsAndRequests]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLookupResult(null);
    setLookupNotFound(false);
    setRequestMode("none");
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
      navigate(`/doctor/patient/${alreadyShared.id}`);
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
        requester_role: "doctor",
        hospital_id: doctorRow.hospital_id,
        reason: requestReason.trim() || null,
        scope_requested: { mode: "all", categories: [], nurse_limited: false },
        status: "pending",
      });

      if (error) {
        setLoadError(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: lookupResult.patient_id,
        action: "access_requested_by_doctor",
        details: { universal_id: lookupResult.universal_id },
      });

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "access_requested",
        patientId: lookupResult.patient_id,
      });

      showToast(t.doctor.requestSentMessage, "success");
      setLookupResult(null);
      setRequestMode("none");
      setRequestReason("");
      await loadPatientsAndRequests();
    } finally {
      setSendingRequest(false);
    }
  };

  return (
    <PageContainer className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.doctor.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {doctorRow.display_name} ({doctorRow.specialty}) — {t.doctor.subtitle}
          </p>
        </div>
        <BigButton asChild variant="outline" className="shrink-0">
          <Link to="/doctor/transfers">
            <ArrowRightLeft aria-hidden="true" />
            <span>{t.transfers.pageTitle}</span>
          </Link>
        </BigButton>
      </div>

      {/* ONE big search box + Scan QR button */}
      <InfoCard>
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <FormField
            id="doctor-patient-search"
            label={t.doctor.searchLabel}
          >
            <Input
              id="doctor-patient-search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value.toUpperCase());
                setLookupNotFound(false);
              }}
              placeholder={t.doctor.searchPlaceholder}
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
              <span>{t.doctor.searchButton}</span>
            </BigButton>
            <BigButton asChild variant="outline">
              <Link to="/scan">
                <QrCode aria-hidden="true" />
                <span>{t.doctor.scanQrButton}</span>
              </Link>
            </BigButton>
          </div>
        </form>
      </InfoCard>

      {loadError && <KindError title={t.common.needHelp} description={loadError} />}

      {/* Found Health Card (NO patient name or PII shown!) */}
      {lookupResult && (
        <InfoCard
          highlighted
          title={t.doctor.requestAccessTitle}
          description={t.doctor.cardExistsNoPiiNote}
          contentClassName="space-y-4"
        >
          <p className="font-mono text-[1.25rem] font-bold text-[#0B2E22] break-all">
            {lookupResult.universal_id}
          </p>

          {requestMode === "none" && (
            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <BigButton
                type="button"
                onClick={() => setRequestMode("consent")}
              >
                <Send aria-hidden="true" />
                <span>{t.doctor.askPermissionButton}</span>
              </BigButton>
              <BigButton
                type="button"
                variant="outline"
                onClick={() => setRequestMode("transfer")}
              >
                <ArrowRightLeft aria-hidden="true" />
                <span>{t.transfers.requestTransferButton}</span>
              </BigButton>
            </div>
          )}

          {requestMode === "consent" && (
            <form onSubmit={handleSendConsentRequest} className="space-y-4">
              <FormField
                id="doctor-req-reason"
                label={t.doctor.requestReasonLabel}
                optionalText={t.common.optional}
              >
                <Input
                  id="doctor-req-reason"
                  value={requestReason}
                  onChange={(e) => setRequestReason(e.target.value)}
                  placeholder={t.doctor.requestReasonPlaceholder}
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
                  onClick={() => setRequestMode("none")}
                >
                  <span>{t.common.cancel}</span>
                </BigButton>
              </div>
            </form>
          )}

          {requestMode === "transfer" &&
            lookupResult.patient_id &&
            lookupResult.universal_id && (
              <TransferRequestPanel
                patientId={lookupResult.patient_id}
                universalId={lookupResult.universal_id}
                onCancel={() => setRequestMode("none")}
                onSuccess={() => {
                  showToast(t.transfers.transferSentMessage, "success");
                  setLookupResult(null);
                  setRequestMode("none");
                  void loadPatientsAndRequests();
                }}
              />
            )}
        </InfoCard>
      )}

      {lookupNotFound && (
        <KindError
          title={t.doctor.noCardMatchTitle}
          description={t.doctor.noCardMatchBody}
        />
      )}

      {/* Approved shared patients */}
      <section className="space-y-4 min-w-0">
        <h2 className="text-[1.4rem] sm:text-[1.5rem] font-bold text-[#0B2E22]">
          {t.doctor.sharedPatientsTitle}
        </h2>

        {loading ? (
          <InfoCard>
            <p className="py-2 text-center text-[1rem] text-[#1B4838]">
              {t.common.loading}
            </p>
          </InfoCard>
        ) : sharedPatients.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
            title={t.doctor.sharedPatientsEmptyTitle}
            description={t.doctor.sharedPatientsEmptyBody}
            action={
              <BigButton asChild variant="outline">
                <Link to="/scan">
                  <QrCode aria-hidden="true" />
                  <span>{t.doctor.scanQrButton}</span>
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
                <div className="space-y-1.5 min-w-0">
                  <p className="text-[0.9rem] font-bold text-[#17724B] tabular-nums break-all">
                    {patient.universal_id}
                  </p>
                  <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                    {patient.full_name}
                  </h3>
                  <p className="text-[0.95rem] text-[#1B4838] break-words">
                    {[
                      patient.blood_group
                        ? `${t.healthCard.bloodGroupLabel}: ${patient.blood_group}`
                        : null,
                      patient.dob,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <BigButton asChild variant="outline" className="sm:w-full">
                  <Link to={`/doctor/patient/${patient.id}`}>
                    <Stethoscope aria-hidden="true" />
                    <span>{t.doctor.openPatientButton}</span>
                  </Link>
                </BigButton>
              </InfoCard>
            ))}
          </div>
        )}
      </section>

      {/* Pending requests */}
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
    </PageContainer>
  );
}

export function DoctorPage() {
  const { t } = useTranslation();
  const { isConfigured, user, loading: authLoading } = useAuth();

  const [doctorRow, setDoctorRow] = useState<DoctorRow | null>(null);
  const [loadingDoctor, setLoadingDoctor] = useState(false);

  const loadDoctorRow = useCallback(async () => {
    if (!supabase || !user) return;
    setLoadingDoctor(true);
    try {
      const { data } = await supabase
        .from("doctors")
        .select("*, hospitals:hospital_id(name, city)")
        .eq("user_id", user.id)
        .maybeSingle();

      setDoctorRow((data as DoctorRow | null) ?? null);
    } finally {
      setLoadingDoctor(false);
    }
  }, [user]);

  useEffect(() => {
    if (isConfigured && user) {
      void loadDoctorRow();
    } else {
      setDoctorRow(null);
    }
  }, [isConfigured, user, loadDoctorRow]);

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
            {t.doctor.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838]">{t.doctor.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingDoctor) {
    return (
      <PageContainer maxWidth="narrow">
        <InfoCard>
          <p className="py-4 text-center text-[1rem] font-medium text-[#1B4838]">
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
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=doctor">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/doctor/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.doctor.applyActionLink}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!doctorRow) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/doctor/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.doctor.applyActionLink}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (doctorRow.status === "pending") {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
            {t.doctor.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {doctorRow.display_name} · {doctorRow.registration_no}
          </p>
        </div>
        <WaitingStatus message={t.doctor.pendingBody} />
      </PageContainer>
    );
  }

  if (doctorRow.status === "rejected") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.doctor.title}
        </h1>
        <AllergyWarning
          message={`${t.doctor.rejectedTitle}${doctorRow.rejection_reason ? ` — ${t.doctor.rejectedReasonLabel}: ${doctorRow.rejection_reason}` : ""}`}
        />
        <BigButton asChild>
          <Link to="/doctor/apply">
            <FilePlus2 aria-hidden="true" />
            <span>{t.doctor.applyActionLink}</span>
          </Link>
        </BigButton>
      </PageContainer>
    );
  }

  if (doctorRow.status === "suspended") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.doctor.title}
        </h1>
        <AllergyWarning
          message={`${t.doctor.suspendedTitle} — ${t.doctor.suspendedBody}`}
        />
      </PageContainer>
    );
  }

  return (
    <MfaGate>
      <VerifiedDoctorWorkspace doctorRow={doctorRow} />
    </MfaGate>
  );
}
