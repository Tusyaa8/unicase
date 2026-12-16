import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Stethoscope,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { EmptyState } from "@/src/components/ui/empty-state";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { PageContainer } from "@/src/components/ui/page-container";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  approveHospitalDoctorRequestRpc,
  fetchHospitalDoctorRequests,
  rejectHospitalDoctorRequestRpc,
} from "@/src/lib/hospital-memberships";
import type { HospitalDoctorItem } from "@/src/types/database";
import { HospitalAdminShell } from "./HospitalAdminShell";

function RequestsContent() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { user, profile } = useAuth();
  const hp = t.pages.hospitalPortal;

  const [requests, setRequests] = useState<HospitalDoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [confirmRejectItem, setConfirmRejectItem] =
    useState<HospitalDoctorItem | null>(null);

  const loadRequests = useCallback(async () => {
    if (!user || profile?.role !== "hospital_admin") return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const rows = await fetchHospitalDoctorRequests();
      setRequests(rows);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.role, t.share.errorLoad]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleApprove = async (item: HospitalDoctorItem) => {
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await approveHospitalDoctorRequestRpc(item.id);
      showToast(`${item.doctor_name} — ${hp.doctorApprovedToast}`, "success");
      await loadRequests();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenRejectConfirm = (item: HospitalDoctorItem) => {
    if (rejectReason.trim().length < 3) {
      setRejectError(hp.rejectReasonRequired);
      return;
    }
    setRejectError(null);
    setConfirmRejectItem(item);
  };

  const handleRejectConfirmed = async () => {
    if (!confirmRejectItem) return;
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setConfirmRejectItem(null);
      setRejectError(hp.rejectReasonRequired);
      return;
    }

    const item = confirmRejectItem;
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await rejectHospitalDoctorRequestRpc(item.id, clean);
      setRejectingId(null);
      setRejectReason("");
      setRejectError(null);
      setConfirmRejectItem(null);
      showToast(`${item.doctor_name} — ${hp.doctorRejectedToast}`, "info");
      await loadRequests();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageContainer className="space-y-6">
      <div className="space-y-3 min-w-0">
        <BigButton asChild variant="outline">
          <Link to="/hospital">
            <ArrowLeft aria-hidden="true" />
            <span>{hp.backToDashboard}</span>
          </Link>
        </BigButton>

        <div className="space-y-1">
          <h1 className="font-semibold text-[#0B2E22] break-words">
            {hp.requestsTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {hp.requestsSubtitle}
          </p>
        </div>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={hp.requestsEmptyTitle}
          description={hp.requestsEmptyBody}
        />
      ) : (
        <div className="space-y-4 min-w-0">
          {requests.map((item) => {
            const isRejectOpen = rejectingId === item.id;
            const isBusy = busyId === item.id;

            return (
              <Card key={item.id} className="border-2 border-[#75B293] bg-white">
                <CardContent className="p-6 space-y-4 min-w-0">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
                      <Stethoscope className="size-6" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="text-[1.25rem] font-semibold text-[#0B2E22] break-words">
                        {item.doctor_name}
                      </h2>
                      <p className="text-[1rem] text-[#1B4838] break-words">
                        <span className="font-medium text-[#0B2E22]">
                          {hp.specialtyLabel}:
                        </span>{" "}
                        {item.specialty}
                      </p>
                      <p className="text-[1rem] text-[#1B4838] break-words">
                        <span className="font-medium text-[#0B2E22]">
                          {hp.regNoLabel}:
                        </span>{" "}
                        {item.registration_no}
                      </p>
                      {item.message && (
                        <p className="text-[1rem] text-[#0B2E22] bg-[#F1F8F4] rounded-xl border border-[#75B293] p-3 mt-2 break-words">
                          <span className="font-medium">{hp.messageLabel}:</span>{" "}
                          {item.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {!isRejectOpen ? (
                    <div className="flex flex-col sm:flex-row flex-wrap gap-3 min-w-0">
                      <BigButton
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => void handleApprove(item)}
                        className="border-[#17724B] text-[#0B2E22]"
                      >
                        <CheckCircle2 aria-hidden="true" />
                        <span>{hp.approveButton}</span>
                      </BigButton>

                      <BigButton
                        type="button"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingId(item.id);
                          setRejectReason("");
                          setRejectError(null);
                        }}
                        className="border-[#B5301B] text-[#B5301B] hover:bg-[#FDF1EE]"
                      >
                        <XCircle aria-hidden="true" />
                        <span>{hp.rejectButton}</span>
                      </BigButton>
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 min-w-0">
                      <FormField
                        id={`reject-reason-${item.id}`}
                        label={hp.rejectReasonLabel}
                        required
                        error={rejectError ?? undefined}
                      >
                        <Input
                          id={`reject-reason-${item.id}`}
                          value={rejectReason}
                          onChange={(e) => {
                            setRejectReason(e.target.value);
                            setRejectError(null);
                          }}
                          placeholder={hp.rejectReasonPlaceholder}
                        />
                      </FormField>

                      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                        <BigButton
                          type="button"
                          variant="coral"
                          disabled={isBusy}
                          onClick={() => handleOpenRejectConfirm(item)}
                        >
                          <XCircle aria-hidden="true" />
                          <span>{hp.confirmRejectButton}</span>
                        </BigButton>
                        <BigButton
                          type="button"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason("");
                            setRejectError(null);
                          }}
                        >
                          <X aria-hidden="true" />
                          <span>{t.common.cancel}</span>
                        </BigButton>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRejectItem)}
        title={hp.confirmRejectTitle}
        description={hp.confirmRejectDoctorBody.replace(
          "{name}",
          confirmRejectItem?.doctor_name ?? ""
        )}
        confirmLabel={hp.confirmRejectButton}
        cancelLabel={t.common.cancel}
        busy={Boolean(busyId)}
        onCancel={() => setConfirmRejectItem(null)}
        onConfirm={() => void handleRejectConfirmed()}
      />
    </PageContainer>
  );
}

export function HospitalRequestsPage() {
  const { t } = useTranslation();
  return (
    <HospitalAdminShell title={t.pages.hospitalPortal.requestsTitle}>
      <RequestsContent />
    </HospitalAdminShell>
  );
}
