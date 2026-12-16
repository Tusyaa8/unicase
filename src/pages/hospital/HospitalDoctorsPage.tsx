import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Stethoscope, UserMinus, X } from "lucide-react";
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
  fetchHospitalDoctors,
  removeHospitalDoctorRpc,
} from "@/src/lib/hospital-memberships";
import type { HospitalDoctorItem } from "@/src/types/database";
import { HospitalAdminShell } from "./HospitalAdminShell";

function DoctorsContent() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { user, profile } = useAuth();
  const hp = t.pages.hospitalPortal;

  const [doctors, setDoctors] = useState<HospitalDoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeReason, setRemoveReason] = useState("");
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [confirmRemoveDoc, setConfirmRemoveDoc] =
    useState<HospitalDoctorItem | null>(null);

  const loadDoctors = useCallback(async () => {
    if (!user || profile?.role !== "hospital_admin") return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const rows = await fetchHospitalDoctors();
      setDoctors(rows);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.role, t.share.errorLoad]);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors]);

  const handleRequestRemove = (item: HospitalDoctorItem) => {
    if (removeReason.trim().length < 3) {
      setRemoveError(hp.removeReasonRequired);
      return;
    }
    setRemoveError(null);
    setConfirmRemoveDoc(item);
  };

  const handleConfirmRemove = async () => {
    if (!confirmRemoveDoc) return;
    const clean = removeReason.trim();
    if (clean.length < 3) {
      setConfirmRemoveDoc(null);
      setRemoveError(hp.removeReasonRequired);
      return;
    }
    const item = confirmRemoveDoc;
    setBusyId(item.id);
    setErrorMsg(null);
    try {
      await removeHospitalDoctorRpc(item.id, clean);
      setRemovingId(null);
      setRemoveReason("");
      setRemoveError(null);
      setConfirmRemoveDoc(null);
      showToast(`${item.doctor_name} — ${hp.doctorRemovedToast}`, "info");
      await loadDoctors();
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BigButton asChild variant="outline">
            <Link to="/hospital">
              <ArrowLeft aria-hidden="true" />
              <span>{hp.backToDashboard}</span>
            </Link>
          </BigButton>
        </div>

        <div className="space-y-1">
          <h1 className="font-semibold text-[#0B2E22] break-words">
            {hp.doctorsTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {hp.doctorsSubtitle}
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
      ) : doctors.length === 0 ? (
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={hp.doctorsEmptyTitle}
          description={hp.doctorsEmptyBody}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
          {doctors.map((item) => {
            const isRemoving = removingId === item.id;
            const isBusy = busyId === item.id;

            return (
              <Card key={item.id} className="border-2 border-[#75B293] bg-white">
                <CardContent className="p-6 space-y-4 min-w-0">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
                      <Stethoscope className="size-6" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="text-[1.2rem] font-semibold text-[#0B2E22] break-words">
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
                    </div>
                  </div>

                  {!isRemoving ? (
                    <BigButton
                      type="button"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => {
                        setRemovingId(item.id);
                        setRemoveReason("");
                        setRemoveError(null);
                      }}
                      className="border-[#B5301B] text-[#B5301B] hover:bg-[#FDF1EE]"
                    >
                      <UserMinus aria-hidden="true" />
                      <span>{hp.removeButton}</span>
                    </BigButton>
                  ) : (
                    <div className="space-y-4 rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 min-w-0">
                      <FormField
                        id={`remove-doc-reason-${item.id}`}
                        label={hp.removeReasonLabel}
                        required
                        error={removeError ?? undefined}
                      >
                        <Input
                          id={`remove-doc-reason-${item.id}`}
                          value={removeReason}
                          onChange={(e) => {
                            setRemoveReason(e.target.value);
                            setRemoveError(null);
                          }}
                          placeholder={hp.removeReasonPlaceholder}
                        />
                      </FormField>

                      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                        <BigButton
                          type="button"
                          variant="coral"
                          disabled={isBusy}
                          onClick={() => handleRequestRemove(item)}
                        >
                          <UserMinus aria-hidden="true" />
                          <span>{hp.removeButton}</span>
                        </BigButton>
                        <BigButton
                          type="button"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => {
                            setRemovingId(null);
                            setRemoveReason("");
                            setRemoveError(null);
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
        open={Boolean(confirmRemoveDoc)}
        title={hp.confirmRemoveTitle}
        description={hp.confirmRemoveDoctorBody.replace(
          "{name}",
          confirmRemoveDoc?.doctor_name ?? ""
        )}
        confirmLabel={hp.removeButton}
        cancelLabel={t.common.cancel}
        busy={Boolean(busyId)}
        onCancel={() => setConfirmRemoveDoc(null)}
        onConfirm={() => void handleConfirmRemove()}
      />
    </PageContainer>
  );
}

export function HospitalDoctorsPage() {
  const { t } = useTranslation();
  return (
    <HospitalAdminShell title={t.pages.hospitalPortal.doctorsTitle}>
      <DoctorsContent />
    </HospitalAdminShell>
  );
}
