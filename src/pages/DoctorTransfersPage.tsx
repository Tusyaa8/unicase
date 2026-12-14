import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Lock,
  LogIn,
  Save,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { MfaGate } from "@/src/components/security/MfaGate";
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
  const { user } = useAuth();

  const [transfers, setTransfers] = useState<DoctorTransferItem[]>([]);
  const [filter, setFilter] = useState<FilterValue>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Per-transfer optional summary editor state for previous doctor
  const [openSummaryId, setOpenSummaryId] = useState<string | null>(null);
  const [summaryDraft, setSummaryDraft] = useState("");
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
    setFeedback(null);
    if (summaryDraft.trim().length < 2) {
      setErrorMsg(t.transfers.validationError);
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
      setFeedback(t.transfers.summarySavedMessage);
      setOpenSummaryId(null);
      setSummaryDraft("");
      emitNotificationsUpdated();
      await loadTransfers();
    } finally {
      setSavingSummary(false);
    }
  };

  const statusTone = (status: TransferRequestStatus) => {
    if (status === "approved") return "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]";
    if (status === "denied") return "border-[#C23B22] bg-[#FDECE9] text-[#8F2816]";
    if (status === "expired") return "border-[#B8DEC9] bg-[#EAF6EF] text-[#2A5C4A]";
    return "border-[#F0B45B] bg-[#FFF4DF] text-[#8A4F08]";
  };

  const filterTabs: { key: FilterValue; label: string }[] = [
    { key: "all", label: t.transfers.filterAll },
    { key: "pending", label: t.transfers.filterPending },
    { key: "approved", label: t.transfers.filterApproved },
    { key: "denied", label: t.transfers.filterDenied },
    { key: "expired", label: t.transfers.filterExpired },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Button asChild variant="outline">
            <Link to="/doctor">
              <ArrowLeft aria-hidden="true" />
              <span>{t.scan.backToDoctor}</span>
            </Link>
          </Button>
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.transfers.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">
            {doctorRow.display_name} — {t.transfers.pageSubtitle}
          </p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t.transfers.pageTitle}>
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.key)}
              className={`min-h-[48px] rounded-xl border px-4 py-2 text-base font-semibold transition-colors cursor-pointer ${
                active
                  ? "border-[#1F8A5B] bg-[#1F8A5B] text-white"
                  : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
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

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : filteredTransfers.length === 0 ? (
        <EmptyState
          icon={<ArrowRightLeft className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.transfers.emptyTitle}
          description={t.transfers.emptyBody}
          action={
            <Button asChild size="lg">
              <Link to="/doctor">
                <Stethoscope aria-hidden="true" />
                <span>{t.scan.backToDoctor}</span>
              </Link>
            </Button>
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
                className={isApproved ? "border-2 border-[#1F8A5B]" : undefined}
              >
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[#1F8A5B]">
                        {isOutgoing
                          ? t.transfers.directionOutgoing
                          : t.transfers.directionIncoming}
                      </p>
                      <CardTitle className="flex flex-wrap items-center gap-2">
                        <span className="font-mono">{item.universal_id}</span>
                        {isApproved && item.patient_name && (
                          <span>— {item.patient_name}</span>
                        )}
                      </CardTitle>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold ${statusTone(item.status)}`}
                    >
                      <Clock className="size-4" aria-hidden="true" />
                      <span>{t.transfers.statusLabels[item.status]}</span>
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border border-[#CFEBDD] bg-[#EAF6EF] p-4 text-base text-[#0F3D2E]">
                    <div>
                      <span className="font-semibold">{t.transfers.fromHospitalLabel}: </span>
                      <span>{item.from_hospital_name || t.healthCard.notSet}</span>
                    </div>
                    <div>
                      <span className="font-semibold">{t.transfers.fromDoctorLabel}: </span>
                      <span>{item.from_doctor_name || t.healthCard.notSet}</span>
                    </div>
                    <div>
                      <span className="font-semibold">{t.transfers.toHospitalLabel}: </span>
                      <span>{item.to_hospital_name || t.healthCard.notSet}</span>
                    </div>
                    <div>
                      <span className="font-semibold">{t.transfers.requestingDoctorLabel}: </span>
                      <span>{item.requesting_doctor_name || t.healthCard.notSet}</span>
                    </div>
                  </div>

                  <p className="text-base text-[#0F3D2E]">
                    <span className="font-semibold">{t.share.reasonLabel}: </span>
                    {item.reason}
                  </p>

                  {isPending && (
                    <p className="text-sm text-[#2A5C4A]">
                      {t.transfers.expiresLabel.replace(
                        "{date}",
                        formatDate(item.expires_at)
                      )}
                    </p>
                  )}

                  {/* CRITICAL: Receiving doctor NEVER sees summary_text until patient approves */}
                  {isOutgoing && !isApproved && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#2A5C4A]">
                      <Lock className="size-5 shrink-0 text-[#1F8A5B] mt-0.5" aria-hidden="true" />
                      <span>
                        {item.has_summary
                          ? t.transfers.summaryLockedNotice
                          : t.transfers.noSummaryNote}
                      </span>
                    </div>
                  )}

                  {/* Unlocked summary for receiving doctor AFTER approval (or incoming doctor's own summary) */}
                  {(isApproved || !isOutgoing) && item.summary_text && (
                    <div className="rounded-xl border border-[#1F8A5B] bg-[#EAF6EF] p-4 space-y-2">
                      <div className="flex items-center gap-2 text-[#0F3D2E] font-bold">
                        <FileText className="size-5 text-[#1F8A5B]" aria-hidden="true" />
                        <span>{t.transfers.summaryUnlockedTitle}</span>
                      </div>
                      <p className="whitespace-pre-line text-base text-[#0F3D2E]">
                        {item.summary_text}
                      </p>
                    </div>
                  )}

                  {/* Previous doctor: optional Transfer Summary editor while pending */}
                  {!isOutgoing && isPending && (
                    <div className="space-y-3 pt-1">
                      {!isEditingSummary ? (
                        <Button
                          type="button"
                          size="lg"
                          variant="secondary"
                          onClick={() => {
                            setOpenSummaryId(item.id);
                            setSummaryDraft(item.summary_text ?? "");
                            setErrorMsg(null);
                          }}
                        >
                          <FileText aria-hidden="true" />
                          <span>{t.transfers.addSummaryTitle}</span>
                        </Button>
                      ) : (
                        <div className="space-y-3 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4">
                          <div className="space-y-1">
                            <Label htmlFor={`summary-${item.id}`}>
                              {t.transfers.addSummaryTitle}
                            </Label>
                            <p className="text-sm text-[#2A5C4A]">
                              {t.transfers.addSummaryHint}
                            </p>
                          </div>
                          <textarea
                            id={`summary-${item.id}`}
                            rows={5}
                            value={summaryDraft}
                            onChange={(e) => setSummaryDraft(e.target.value)}
                            placeholder={t.transfers.summaryPlaceholder}
                            className="w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                          />
                          <div className="flex flex-wrap gap-3">
                            <Button
                              type="button"
                              size="lg"
                              disabled={savingSummary}
                              onClick={() => void handleSaveSummary(item.id)}
                            >
                              <Save aria-hidden="true" />
                              <span>
                                {savingSummary
                                  ? t.transfers.savingSummary
                                  : t.transfers.saveSummaryButton}
                              </span>
                            </Button>
                            <Button
                              type="button"
                              size="lg"
                              variant="outline"
                              onClick={() => {
                                setOpenSummaryId(null);
                                setSummaryDraft("");
                              }}
                            >
                              {t.common.cancel}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Receiving doctor: open patient chart ONLY once approved */}
                  {isOutgoing && isApproved && (
                    <div className="pt-1">
                      <Button asChild size="lg">
                        <Link to={`/doctor/patient/${item.patient_id}`}>
                          <Stethoscope aria-hidden="true" />
                          <span>{t.doctor.openPatientButton}</span>
                        </Link>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-sm text-[#2A5C4A] text-center">{t.transfers.disclaimer}</p>
    </div>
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
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.transfers.pageTitle}</h1>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loadingDoctor) {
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

  if (!user || !doctorRow) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
          action={
            <Button asChild size="lg">
              <Link to={user ? "/doctor/apply" : "/login"}>
                {user ? <FilePlus2 aria-hidden="true" /> : <LogIn aria-hidden="true" />}
                <span>{user ? t.doctor.applyActionLink : t.nav.signIn}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (doctorRow.status === "pending") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.transfers.pageTitle}</h1>
        <WaitingStatus message={t.doctor.pendingBody} />
      </div>
    );
  }

  if (doctorRow.status !== "verified") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.transfers.pageTitle}</h1>
        <AllergyWarning message={t.doctor.suspendedBody} />
      </div>
    );
  }

  return (
    <MfaGate>
      <VerifiedDoctorTransfers doctorRow={doctorRow} />
    </MfaGate>
  );
}
