import { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Send, X } from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { FormField } from "@/src/components/ui/form-field";
import { KindError } from "@/src/components/ui/kind-error";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  emitNotificationsUpdated,
  triggerNotificationEmail,
} from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import type { HospitalRow, VerifiedDoctorViewRow } from "@/src/types/database";

interface TransferRequestPanelProps {
  patientId: string;
  universalId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function TransferRequestPanel({
  patientId,
  universalId,
  onSuccess,
  onCancel,
}: TransferRequestPanelProps) {
  const { t } = useTranslation();

  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [doctors, setDoctors] = useState<VerifiedDoctorViewRow[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(true);

  const [fromHospitalId, setFromHospitalId] = useState("");
  const [fromDoctorId, setFromDoctorId] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    hospital?: string;
    doctor?: string;
    reason?: string;
  }>({});

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let cancelled = false;

    const loadDirectory = async () => {
      setLoadingDirectory(true);
      try {
        const [hospRes, docRes] = await Promise.all([
          client.from("hospitals").select("*").order("name"),
          client.from("verified_doctors_view").select("*").order("display_name"),
        ]);
        if (!cancelled) {
          setHospitals((hospRes.data as HospitalRow[]) ?? []);
          setDoctors((docRes.data as VerifiedDoctorViewRow[]) ?? []);
        }
      } finally {
        if (!cancelled) setLoadingDirectory(false);
      }
    };

    void loadDirectory();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    if (!fromHospitalId) return doctors;
    const matched = doctors.filter((d) => d.hospital_id === fromHospitalId);
    return matched.length > 0 ? matched : doctors;
  }, [doctors, fromHospitalId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    const nextErrors: typeof fieldErrors = {};

    if (!fromHospitalId) nextErrors.hospital = t.transfers.validationError;
    if (!fromDoctorId) nextErrors.doctor = t.transfers.validationError;
    if (reason.trim().length < 2) nextErrors.reason = t.transfers.validationError;

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const { data: transferId, error } = await supabase.rpc(
        "create_transfer_request",
        {
          target_patient_id: patientId,
          target_from_hospital_id: fromHospitalId,
          target_from_doctor_id: fromDoctorId,
          transfer_reason: reason.trim(),
        }
      );

      if (error) {
        setErrorMsg(error.message || t.share.errorAction);
        return;
      }

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "transfer_requested",
        patientId,
        transferRequestId: typeof transferId === "string" ? transferId : undefined,
      });
      onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border-2 border-[#75B090] bg-[#EAF6EF] p-5 min-w-0"
    >
      <div className="space-y-1.5 min-w-0">
        <div className="flex items-center gap-2 text-[#0B2E22]">
          <ArrowRightLeft className="size-6 shrink-0 text-[#17724B]" aria-hidden="true" />
          <h3 className="text-[1.25rem] font-bold break-words">
            {t.transfers.requestModalTitle}
          </h3>
        </div>
        <p className="text-[0.95rem] font-mono font-bold text-[#17724B] break-all">
          {universalId}
        </p>
        <p className="text-[1rem] text-[#1B4838] break-words">
          {t.transfers.requestModalHint}
        </p>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <div className="space-y-4">
        <FormField
          id={`transfer-hosp-${patientId}`}
          label={t.transfers.previousHospitalLabel}
          required
          error={fieldErrors.hospital}
        >
          <select
            id={`transfer-hosp-${patientId}`}
            value={fromHospitalId}
            disabled={loadingDirectory}
            onChange={(e) => {
              setFromHospitalId(e.target.value);
              setFromDoctorId("");
              setFieldErrors((prev) => ({ ...prev, hospital: undefined }));
            }}
            className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
          >
            <option value="">{t.transfers.previousHospitalPlaceholder}</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.city})
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id={`transfer-doc-${patientId}`}
          label={t.transfers.previousDoctorLabel}
          required
          error={fieldErrors.doctor}
        >
          <select
            id={`transfer-doc-${patientId}`}
            value={fromDoctorId}
            disabled={loadingDirectory}
            onChange={(e) => {
              setFromDoctorId(e.target.value);
              setFieldErrors((prev) => ({ ...prev, doctor: undefined }));
            }}
            className="flex min-h-[56px] w-full rounded-xl border-2 border-[#75B090] bg-white px-4 py-2 text-[1rem] text-[#0B2E22]"
          >
            <option value="">{t.transfers.previousDoctorPlaceholder}</option>
            {filteredDoctors.map((d) => (
              <option key={d.doctor_id} value={d.doctor_id}>
                {d.display_name} ({d.specialty})
                {!fromHospitalId && d.hospital_name ? ` — ${d.hospital_name}` : ""}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id={`transfer-reason-${patientId}`}
          label={t.transfers.reasonLabel}
          required
          error={fieldErrors.reason}
        >
          <textarea
            id={`transfer-reason-${patientId}`}
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setFieldErrors((prev) => ({ ...prev, reason: undefined }));
            }}
            placeholder={t.transfers.reasonPlaceholder}
            className="w-full min-h-[96px] rounded-xl border-2 border-[#75B090] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] placeholder:text-[#3A6856]"
          />
        </FormField>
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <BigButton type="submit" disabled={submitting || loadingDirectory}>
          <Send aria-hidden="true" />
          <span>
            {submitting
              ? t.transfers.sendingTransfer
              : t.transfers.sendTransferButton}
          </span>
        </BigButton>
        <BigButton type="button" variant="outline" onClick={onCancel}>
          <X aria-hidden="true" />
          <span>{t.common.cancel}</span>
        </BigButton>
      </div>
    </form>
  );
}
