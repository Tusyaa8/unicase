import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FilePlus2,
  LogIn,
  QrCode,
  RotateCcw,
  Search,
  Send,
  Stethoscope,
  Users,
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
  MyPatientListItem,
  PatientRow,
} from "@/src/types/database";
import { cn } from "@/src/lib/utils";

function VerifiedDoctorWorkspace({ doctorRow }: { doctorRow: DoctorRow }) {
  const { t, language } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [myPatients, setMyPatients] = useState<MyPatientListItem[]>([]);
  const [loadingMyPatients, setLoadingMyPatients] = useState(true);
  const [myPatientsError, setMyPatientsError] = useState<string | null>(null);
  const [askingPatientId, setAskingPatientId] = useState<string | null>(null);
  const [patientFilter, setPatientFilter] = useState<"all" | "shared" | "waiting">("all");
  const [patientFilterQuery, setPatientFilterQuery] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const [sharedPatients, setSharedPatients] = useState<PatientRow[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AccessRequestRow[]>(
    []
  );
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

  const loadMyPatients = useCallback(async () => {
    if (!supabase || !user) return;
    setLoadingMyPatients(true);
    setMyPatientsError(null);
    try {
      const { data, error } = await supabase.rpc("get_my_patients");
      if (error) {
        if (import.meta.env.DEV) {
          console.error("[DoctorPage] get_my_patients", {
            code: error.code,
            message: error.message,
            details: error.details,
            hint: error.hint,
          });
        }
        setMyPatientsError(t.doctor.myPatientsErrorLoad);
        return;
      }
      setMyPatients((data as MyPatientListItem[]) ?? []);
    } finally {
      setLoadingMyPatients(false);
    }
  }, [user, t.doctor.myPatientsErrorLoad]);

  const loadPatientsAndRequests = useCallback(async () => {
    if (!supabase || !user) return;
    setLoadError(null);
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
  }, [user]);

  useEffect(() => {
    void loadMyPatients();
    void loadPatientsAndRequests();
  }, [loadMyPatients, loadPatientsAndRequests]);

  const formatShortDate = (iso: string | null) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString(
        language === "ta" ? "ta-IN" : "en-IN",
        { day: "numeric", month: "short", year: "numeric" }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  const formatAccessStatus = (row: MyPatientListItem): string => {
    if (row.access_status === "shared") {
      if (row.shared_until) {
        return t.doctor.statusSharedUntil.replace(
          "{date}",
          formatShortDate(row.shared_until)
        );
      }
      return t.doctor.statusShared;
    }
    if (row.access_status === "expired") {
      return t.doctor.statusExpired;
    }
    return t.doctor.statusWaiting;
  };

  const getStatusBadgeClass = (
    status: MyPatientListItem["access_status"]
  ): string => {
    if (status === "shared") {
      return "bg-[#D5EDE0] text-[#0B2E22] border-[#17724B]";
    }
    if (status === "expired") {
      return "bg-[#EEF1F0] text-[#3F4D48] border-[#B4C0BC]";
    }
    return "bg-[#FFF4DF] text-[#78350F] border-[#E0A443]";
  };

  const filterCounts = useMemo(() => {
    const shared = myPatients.filter((p) => p.access_status === "shared").length;
    const waiting = myPatients.filter((p) => !p.has_active_grant).length;
    return {
      all: myPatients.length,
      shared,
      waiting,
    };
  }, [myPatients]);

  const filteredPatients = useMemo(() => {
    const term = patientFilterQuery.trim().toLowerCase();
    return myPatients.filter((row) => {
      if (patientFilter === "shared" && row.access_status !== "shared") {
        return false;
      }
      if (patientFilter === "waiting" && row.has_active_grant) {
        return false;
      }
      if (!term) return true;
      return (
        row.full_name.toLowerCase().includes(term) ||
        row.universal_id.toLowerCase().includes(term)
      );
    });
  }, [myPatients, patientFilter, patientFilterQuery]);

  const handleQuickAskPermission = async (row: MyPatientListItem) => {
    if (!supabase || !user || row.has_active_grant || row.has_pending_request) {
      return;
    }
    setAskingPatientId(row.patient_id);
    setMyPatientsError(null);
    try {
      const { error } = await supabase.from("access_requests").insert({
        patient_id: row.patient_id,
        requester_user_id: user.id,
        requester_role: "doctor",
        hospital_id: doctorRow.hospital_id,
        reason: null,
        scope_requested: { mode: "all", categories: [], nurse_limited: false },
        status: "pending",
      });

      if (error) {
        if (import.meta.env.DEV) {
          console.error("[DoctorPage] quickAskPermission", {
            code: error.code,
            message: error.message,
            details: error.details,
            hint: error.hint,
          });
        }
        setMyPatientsError(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: row.patient_id,
        action: "access_requested_by_doctor",
        details: { universal_id: row.universal_id, via: "my_patients_list" },
      });

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "access_requested",
        patientId: row.patient_id,
      });

      showToast(t.doctor.requestSentMessage, "success");
      await Promise.all([loadMyPatients(), loadPatientsAndRequests()]);
    } finally {
      setAskingPatientId(null);
    }
  };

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

      {/* Find patient search box + Scan QR button (always visible at top) */}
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
              variant={lookupResult || selectedPatientId ? "outline" : "default"}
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

      {/* My patients list (below the Find patient search box) */}
      <section
        aria-labelledby="my-patients-heading"
        className="space-y-4 min-w-0"
      >
        <div className="space-y-1.5 min-w-0">
          <h2
            id="my-patients-heading"
            className="text-[1.4rem] sm:text-[1.5rem] font-semibold text-[#0B2E22] flex flex-wrap items-center gap-2"
          >
            <Users className="size-6 shrink-0 text-[#17724B]" aria-hidden="true" />
            <span>
              {t.doctor.myPatientsTitle}
              {!loadingMyPatients ? ` (${myPatients.length})` : ""}
            </span>
          </h2>
          <p className="text-[0.95rem] text-[#1B4838] leading-relaxed break-words">
            {t.doctor.myPatientsPrivacyNote}
          </p>
        </div>

        {myPatientsError && (
          <KindError title={t.common.needHelp} description={myPatientsError} />
        )}

        {loadingMyPatients ? (
          <InfoCard>
            <p className="py-3 text-center text-[1rem] text-[#1B4838]">
              {t.common.loading}
            </p>
          </InfoCard>
        ) : myPatients.length === 0 ? (
          <EmptyState
            icon={<Users className="size-8 text-[#17724B]" aria-hidden="true" />}
            title={t.doctor.myPatientsEmptyTitle}
            description={t.doctor.myPatientsEmptyBody}
          />
        ) : (
          <div className="space-y-4 min-w-0">
            {/* Compact search box + All / Shared / Waiting filter chips */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 min-w-0">
              <div className="w-full lg:max-w-md min-w-0">
                <FormField
                  id="my-patients-filter"
                  label={t.doctor.myPatientsSearchLabel}
                >
                  <Input
                    id="my-patients-filter"
                    value={patientFilterQuery}
                    onChange={(e) => setPatientFilterQuery(e.target.value)}
                    placeholder={t.doctor.myPatientsSearchPlaceholder}
                  />
                </FormField>
              </div>

              <div
                role="group"
                aria-label={t.doctor.myPatientsTitle}
                className="flex flex-wrap gap-2.5 min-w-0"
              >
                <button
                  type="button"
                  aria-pressed={patientFilter === "all"}
                  onClick={() => setPatientFilter("all")}
                  className={cn(
                    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-[0.95rem] font-medium transition-colors cursor-pointer",
                    patientFilter === "all"
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  <Users className="size-4 shrink-0 text-[#17724B]" aria-hidden="true" />
                  <span>
                    {t.doctor.filterAll} ({filterCounts.all})
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={patientFilter === "shared"}
                  onClick={() => setPatientFilter("shared")}
                  className={cn(
                    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-[0.95rem] font-medium transition-colors cursor-pointer",
                    patientFilter === "shared"
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  <CheckCircle2 className="size-4 shrink-0 text-[#17724B]" aria-hidden="true" />
                  <span>
                    {t.doctor.filterShared} ({filterCounts.shared})
                  </span>
                </button>

                <button
                  type="button"
                  aria-pressed={patientFilter === "waiting"}
                  onClick={() => setPatientFilter("waiting")}
                  className={cn(
                    "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2 text-[0.95rem] font-medium transition-colors cursor-pointer",
                    patientFilter === "waiting"
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  <Clock className="size-4 shrink-0 text-[#7A4406]" aria-hidden="true" />
                  <span>
                    {t.doctor.filterWaiting} ({filterCounts.waiting})
                  </span>
                </button>
              </div>
            </div>

            {filteredPatients.length === 0 ? (
              <InfoCard contentClassName="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[1rem] text-[#1B4838] break-words">
                  {t.doctor.noFilterMatches}
                </p>
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setPatientFilter("all");
                    setPatientFilterQuery("");
                  }}
                >
                  <RotateCcw aria-hidden="true" />
                  <span>{t.doctor.clearFilterButton}</span>
                </BigButton>
              </InfoCard>
            ) : (
              <>
                {/* Desktop table (md+) */}
                <div className="hidden md:block rounded-2xl border-2 border-[#76B292] bg-white overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[#D5EDE0] bg-[#E3F2EA] text-[#0B2E22]">
                        <th className="px-5 py-4 text-[0.95rem] font-semibold">
                          {t.doctor.colPatientName}
                        </th>
                        <th className="px-4 py-4 text-[0.95rem] font-semibold">
                          {t.doctor.colAge}
                        </th>
                        <th className="px-4 py-4 text-[0.95rem] font-semibold">
                          {t.doctor.colCardNumber}
                        </th>
                        <th className="px-4 py-4 text-[0.95rem] font-semibold">
                          {t.doctor.colStatus}
                        </th>
                        <th className="px-5 py-4 text-[0.95rem] font-semibold text-right">
                          {t.doctor.colAction}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPatients.map((row) => {
                        const ageText =
                          row.age_years !== null
                            ? t.doctor.ageYears.replace(
                                "{age}",
                                String(row.age_years)
                              )
                            : t.doctor.ageUnknown;
                        const isExpanded =
                          !row.has_active_grant &&
                          selectedPatientId === row.patient_id;

                        return (
                          <Fragment key={row.patient_id}>
                            <tr
                              onClick={() => {
                                if (row.has_active_grant) {
                                  navigate(`/doctor/patient/${row.patient_id}`);
                                } else {
                                  setSelectedPatientId(
                                    isExpanded ? null : row.patient_id
                                  );
                                }
                              }}
                              className={cn(
                                "border-b border-[#D5EDE0] last:border-b-0 cursor-pointer transition-colors",
                                isExpanded
                                  ? "bg-[#F1F8F4]"
                                  : "hover:bg-[#F1F8F4]"
                              )}
                            >
                              <td className="px-5 py-4 text-[1rem] font-semibold text-[#0B2E22] break-words">
                                {row.full_name}
                              </td>
                              <td className="px-4 py-4 text-[0.95rem] text-[#1B4838] whitespace-nowrap">
                                {ageText}
                              </td>
                              <td className="px-4 py-4 font-mono text-[0.95rem] font-medium text-[#17724B] whitespace-nowrap">
                                {row.universal_id}
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={cn(
                                    "inline-flex items-center rounded-lg border px-2.5 py-1 text-[0.85rem] font-medium",
                                    getStatusBadgeClass(row.access_status)
                                  )}
                                >
                                  {formatAccessStatus(row)}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-right">
                                <div className="inline-flex justify-end">
                                  {row.has_active_grant ? (
                                    <BigButton
                                      asChild
                                      variant="outline"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Link to={`/doctor/patient/${row.patient_id}`}>
                                        <Stethoscope aria-hidden="true" />
                                        <span>{t.doctor.openPatientButton}</span>
                                      </Link>
                                    </BigButton>
                                  ) : (
                                    <button
                                      type="button"
                                      aria-expanded={isExpanded}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedPatientId(
                                          isExpanded ? null : row.patient_id
                                        );
                                      }}
                                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-[#76B292] bg-white px-4 py-2 text-[0.95rem] font-medium text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
                                    >
                                      {isExpanded ? (
                                        <ChevronUp
                                          className="size-4 shrink-0 text-[#17724B]"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <ChevronDown
                                          className="size-4 shrink-0 text-[#17724B]"
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span>
                                        {isExpanded
                                          ? t.doctor.hideRequestLabel
                                          : t.doctor.tapToRequestLabel}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr className="border-b border-[#D5EDE0] last:border-b-0 bg-[#F1F8F4]">
                                <td colSpan={5} className="px-5 py-4">
                                  {row.has_pending_request ? (
                                    <WaitingStatus
                                      message={t.doctor.requestSentWaiting}
                                    />
                                  ) : (
                                    <div className="flex flex-wrap items-center justify-end gap-3">
                                      <BigButton
                                        type="button"
                                        disabled={askingPatientId === row.patient_id}
                                        onClick={() =>
                                          void handleQuickAskPermission(row)
                                        }
                                      >
                                        <Send aria-hidden="true" />
                                        <span>{t.doctor.askPermissionButton}</span>
                                      </BigButton>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile stacked cards (< md) */}
                <div className="space-y-3 md:hidden min-w-0">
                  {filteredPatients.map((row) => {
                    const ageText =
                      row.age_years !== null
                        ? t.doctor.ageYears.replace(
                            "{age}",
                            String(row.age_years)
                          )
                        : t.doctor.ageUnknown;
                    const isExpanded =
                      !row.has_active_grant &&
                      selectedPatientId === row.patient_id;

                    if (row.has_active_grant) {
                      return (
                        <Link
                          key={row.patient_id}
                          to={`/doctor/patient/${row.patient_id}`}
                          className="block rounded-2xl border-2 border-[#76B292] bg-white p-4 space-y-2.5 hover:bg-[#F1F8F4] transition-colors min-w-0"
                        >
                          <p className="font-mono text-[0.95rem] font-medium text-[#17724B] break-all">
                            {row.universal_id}
                          </p>
                          <h3 className="text-[1.15rem] font-semibold text-[#0B2E22] break-words">
                            {row.full_name}
                          </h3>
                          <p className="text-[0.95rem] text-[#1B4838]">
                            {t.doctor.colAge}: {ageText}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-lg border px-2.5 py-1 text-[0.85rem] font-medium break-words",
                                getStatusBadgeClass(row.access_status)
                              )}
                            >
                              {formatAccessStatus(row)}
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[0.95rem] font-medium text-[#17724B]">
                              <Stethoscope className="size-4 shrink-0" aria-hidden="true" />
                              <span>{t.doctor.openPatientButton}</span>
                            </span>
                          </div>
                        </Link>
                      );
                    }

                    return (
                      <div
                        key={row.patient_id}
                        className="rounded-2xl border-2 border-[#76B292] bg-white overflow-hidden min-w-0"
                      >
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setSelectedPatientId(
                              isExpanded ? null : row.patient_id
                            )
                          }
                          className="w-full text-left p-4 space-y-2 hover:bg-[#F1F8F4] transition-colors cursor-pointer min-w-0"
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <p className="font-mono text-[0.95rem] font-medium text-[#17724B] break-all">
                              {row.universal_id}
                            </p>
                            {isExpanded ? (
                              <ChevronUp
                                className="size-5 shrink-0 text-[#17724B]"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="size-5 shrink-0 text-[#17724B]"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <h3 className="text-[1.15rem] font-semibold text-[#0B2E22] break-words">
                            {row.full_name}
                          </h3>
                          <p className="text-[0.95rem] text-[#1B4838]">
                            {t.doctor.colAge}: {ageText}
                          </p>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-lg border px-2.5 py-1 text-[0.85rem] font-medium break-words",
                              getStatusBadgeClass(row.access_status)
                            )}
                          >
                            {formatAccessStatus(row)}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="border-t border-[#D5EDE0] bg-[#F1F8F4] p-4 min-w-0">
                            {row.has_pending_request ? (
                              <WaitingStatus
                                message={t.doctor.requestSentWaiting}
                              />
                            ) : (
                              <BigButton
                                type="button"
                                className="w-full"
                                disabled={askingPatientId === row.patient_id}
                                onClick={() =>
                                  void handleQuickAskPermission(row)
                                }
                              >
                                <Send aria-hidden="true" />
                                <span>{t.doctor.askPermissionButton}</span>
                              </BigButton>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Pending requests */}
      {pendingRequests.length > 0 && (
        <section className="space-y-3 min-w-0">
          <div className="flex items-center gap-2.5">
            <Clock className="size-5 shrink-0 text-[#7A4406]" aria-hidden="true" />
            <h2 className="text-[1.25rem] font-semibold text-[#0B2E22]">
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
