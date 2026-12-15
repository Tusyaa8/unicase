import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRightLeft,
  Clock,
  FilePlus2,
  FileText,
  Lock,
  LogIn,
  Save,
  Stethoscope,
  X,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { MfaGate } from "@/src/components/security/MfaGate";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated } from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import type {
  DoctorRow,
  DoctorTransferItem,
  TransferRequestStatus,
} from "@/src/types/database";

type FilterValue = "all" | TransferRequestStatus;

function VerifiedDoctorTransfers({ doctorRow }: { doctorRow: DoctorRow }) {
  const { t, language } = useTranslation();
  const { showToast } = useToast();
  const { user } = useAuth();

  const [transfers, setTransfers] = useState<DoctorTransferItem[]>([]);
  const [filter, setFilter] = useState<FilterValue>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Per-transfer optional summary editor state for previous doctor
  const [openSummaryId, setOpenSummaryId] = useState<string | null>(null);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [savingSummary, setSavingSummary] = useState(false);

  const loadTransfers = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc("get_doctor_transfers");
      if (error) {
        setErrorMsg(t.transfers.loadError);
        return;
      }
      setTransfers((data as DoctorTransferItem[]) ?? []);
      if (user) {
        await supabase
          .from("notifications")
          .update({ read_at: new Date().toISOString() })
          .eq("user_id", user.id)
          .eq("link", "/doctor/transfers")
          .is("read_at", null);
        emitNotificationsUpdated();
      }
    } finally {
      setLoading(false);
    }
  }, [t.transfers.loadError, user]);

  useEffect(() => {
    void loadTransfers();
  }, [loadTransfers]);

  const filteredTransfers = useMemo(() => {
    if (filter === "all") return transfers;
    return transfers.filter((item) => item.status === filter);
  }, [transfers, filter]);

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

  const handleSaveSummary = async (transferId: string) => {
    if (!supabase) return;
    setErrorMsg(null);
    setSummaryError(null);
    if (summaryDraft.trim().length < 2) {
      setSummaryError(t.transfers.validationError);
      return;
    }

    setSavingSummary(true);
    try {
      const { error } = await supabase.rpc("add_transfer_summary", {
        target_transfer_id: transferId,
        summary: summaryDraft.trim(),
      });
      if (error) {
        setErrorMsg(error.message || t.transfers.loadError);
        return;
      }
      showToast(t.transfers.summarySavedMessage, "success");
      setOpenSummaryId(null);
      setSummaryDraft("");
      emitNotificationsUpdated();
      await loadTransfers();
    } finally {
      setSavingSummary(false);
    }
  };

  const statusTone = (status: TransferRequestStatus) => {
    if (status === "approved") return "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]";
    if (status === "denied") return "border-[#B5301B] bg-[#FDF1EE] text-[#8F2816]";
    if (status === "expired") return "border-[#75B293] bg-[#E3F2EA] text-[#1B4838]";
    return "border-[#E7B673] bg-[#FFF4DF] text-[#7A4405]";
  };

  const filterTabs: { key: FilterValue; label: string }[] = [
    { key: "all", label: t.transfers.filterAll },
    { key: "pending", label: t.transfers.filterPending },
    { key: "approved", label: t.transfers.filterApproved },
    { key: "denied", label: t.transfers.filterDenied },
    { key: "expired", label: t.transfers.filterExpired },
  ];

  return (
    <PageContainer className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1 space-y-2">
          <BigButton asChild variant="outline">
            <Link to="/doctor">
              <ArrowLeft aria-hidden="true" />
              <span>{t.scan.backToDoctor}</span>
            </Link>
          </BigButton>
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words pt-2">
            {t.transfers.pageTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {doctorRow.display_name} — {t.transfers.pageSubtitle}
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div
        className="flex flex-wrap gap-2.5"
        role="tablist"
        aria-label={t.transfers.pageTitle}
      >
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={`min-h-[56px] rounded-xl border-2 px-4 py-2.5 text-[1rem] font-bold transition-colors cursor-pointer ${
                active
                  ? "border-[#17724B] bg-[#17724B] text-white"
                  : "border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : filteredTransfers.length === 0 ? (
        <EmptyState
          icon={<ArrowRightLeft className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.transfers.emptyTitle}
          description={t.transfers.emptyBody}
          action={
            <BigButton asChild>
              <Link to="/doctor">
                <Stethoscope aria-hidden="true" />
                <span>{t.scan.backToDoctor}</span>
              </Link>
            </BigButton>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredTransfers.map((item) => {
            const isApproved = item.status === "approved";
            const isPending =
              item.status === "pending" &&
              new Date(item.expires_at).getTime() > Date.now();
            const isOutgoing = item.direction === "outgoing";
            const isEditingSummary = openSummaryId === item.id;

            return (
              <Card
                key={item.id}
                className={isApproved ? "border-2 border-[#17724B]" : undefined}
              >
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="text-[0.95rem] font-bold text-[#17724B]">
                        {isOutgoing
                          ? t.transfers.directionOutgoing
                          : t.transfers.directionIncoming}
                      </p>
                      <CardTitle className="flex flex-wrap items-center gap-2 break-words">
                        <span className="font-mono break-all">{item.universal_id}</span>
                        {isApproved && item.patient_name && (
                          <span className="break-words">— {item.patient_name}</span>
                        )}
                      </CardTitle>
                    </div>
                    <span
                      className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-[0.9rem] font-bold ${statusTone(item.status)}`}
                    >
                      <Clock className="size-4 shrink-0" aria-hidden="true" />
                      <span>{t.transfers.statusLabels[item.status]}</span>
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 text-[1rem] text-[#0B2E22]">
                    <div className="break-words">
                      <span className="font-bold">{t.transfers.fromHospitalLabel}: </span>
                      <span>{item.from_hospital_name || t.healthCard.notSet}</span>
                    </div>
                    <div className="break-words">
                      <span className="font-bold">{t.transfers.fromDoctorLabel}: </span>
                      <span>{item.from_doctor_name || t.healthCard.notSet}</span>
                    </div>
                    <div className="break-words">
                      <span className="font-bold">{t.transfers.toHospitalLabel}: </span>
                      <span>{item.to_hospital_name || t.healthCard.notSet}</span>
                    </div>
                    <div className="break-words">
                      <span className="font-bold">{t.transfers.requestingDoctorLabel}: </span>
                      <span>{item.requesting_doctor_name || t.healthCard.notSet}</span>
                    </div>
                  </div>

                  <p className="text-[1rem] text-[#0B2E22] break-words">
                    <span className="font-bold">{t.share.reasonLabel}: </span>
                    {item.reason}
                  </p>

                  {isPending && (
                    <p className="text-[0.95rem] text-[#1B4838]">
                      {t.transfers.expiresLabel.replace(
                        "{date}",
                        formatDate(item.expires_at)
                      )}
                    </p>
                  )}

                  {/* CRITICAL: Receiving doctor NEVER sees summary_text until patient approves */}
                  {isOutgoing && !isApproved && (
                    <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#75B293] bg-white px-4 py-3 text-[1rem] text-[#1B4838]">
                      <Lock className="size-5 shrink-0 text-[#17724B] mt-0.5" aria-hidden="true" />
                      <span className="min-w-0 break-words">
                        {item.has_summary
                          ? t.transfers.summaryLockedNotice
                          : t.transfers.noSummaryNote}
                      </span>
                    </div>
                  )}

                  {/* Unlocked summary for receiving doctor AFTER approval */}
                  {(isApproved || !isOutgoing) && item.summary_text && (
                    <div className="rounded-xl border-2 border-[#17724B] bg-[#E3F2EA] p-4 space-y-2">
                      <div className="flex items-center gap-2 text-[#0B2E22] font-bold">
                        <FileText className="size-5 text-[#17724B] shrink-0" aria-hidden="true" />
                        <span>{t.transfers.summaryUnlockedTitle}</span>
                      </div>
                      <p className="whitespace-pre-line text-[1rem] text-[#0B2E22] break-words">
                        {item.summary_text}
                      </p>
                    </div>
                  )}

                  {/* Previous doctor: optional Transfer Summary editor while pending */}
                  {!isOutgoing && isPending && (
                    <div className="space-y-3 pt-1">
                      {!isEditingSummary ? (
                        <BigButton
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setOpenSummaryId(item.id);
                            setSummaryDraft(item.summary_text ?? "");
                            setSummaryError(null);
                            setErrorMsg(null);
                          }}
                        >
                          <FileText aria-hidden="true" />
                          <span>{t.transfers.addSummaryTitle}</span>
                        </BigButton>
                      ) : (
                        <div className="space-y-4 rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 sm:p-5">
                          <FormField
                            id={`summary-${item.id}`}
                            label={t.transfers.addSummaryTitle}
                            hint={t.transfers.addSummaryHint}
                            error={summaryError}
                          >
                            <textarea
                              id={`summary-${item.id}`}
                              rows={5}
                              value={summaryDraft}
                              onChange={(e) => {
                                setSummaryDraft(e.target.value);
                                setSummaryError(null);
                              }}
                              placeholder={t.transfers.summaryPlaceholder}
                              className="w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2"
                            />
                          </FormField>
                          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                            <BigButton
                              type="button"
                              disabled={savingSummary}
                              onClick={() => void handleSaveSummary(item.id)}
                            >
                              <Save aria-hidden="true" />
                              <span>
                                {savingSummary
                                  ? t.transfers.savingSummary
                                  : t.transfers.saveSummaryButton}
                              </span>
                            </BigButton>
                            <BigButton
                              type="button"
                              variant="outline"
                              onClick={() => {
                                setOpenSummaryId(null);
                                setSummaryDraft("");
                                setSummaryError(null);
                              }}
                            >
                              <X aria-hidden="true" />
                              <span>{t.common.cancel}</span>
                            </BigButton>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Receiving doctor: open patient chart ONLY once approved */}
                  {isOutgoing && isApproved && (
                    <div className="pt-1">
                      <BigButton asChild>
                        <Link to={`/doctor/patient/${item.patient_id}`}>
                          <Stethoscope aria-hidden="true" />
                          <span>{t.doctor.openPatientButton}</span>
                        </Link>
                      </BigButton>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-[0.95rem] text-[#1B4838] text-center break-words">
        {t.transfers.disclaimer}
      </p>
    </PageContainer>
  );
}

export function DoctorTransfersPage() {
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
      <PageContainer>
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.transfers.pageTitle}
        </h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingDoctor) {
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

  if (!user || !doctorRow) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to={user ? "/doctor/apply" : "/login"}>
                {user ? <FilePlus2 aria-hidden="true" /> : <LogIn aria-hidden="true" />}
                <span>{user ? t.doctor.applyActionLink : t.nav.signIn}</span>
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
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.transfers.pageTitle}
        </h1>
        <WaitingStatus message={t.doctor.pendingBody} />
      </PageContainer>
    );
  }

  if (doctorRow.status !== "verified") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.transfers.pageTitle}
        </h1>
        <AllergyWarning message={t.doctor.suspendedBody} />
      </PageContainer>
    );
  }

  return (
    <MfaGate>
      <VerifiedDoctorTransfers doctorRow={doctorRow} />
    </MfaGate>
  );
}
