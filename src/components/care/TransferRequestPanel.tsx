import { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Send, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Label } from "@/src/components/ui/label";
import { KindError } from "@/src/components/ui/kind-error";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated, triggerNotificationEmail } from "@/src/lib/notifications";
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

    if (!fromHospitalId || !fromDoctorId || reason.trim().length < 2) {
      setErrorMsg(t.transfers.validationError);
      return;
    }

    setSubmitting(true);
    try {
      const { data: transferId, error } = await supabase.rpc("create_transfer_request", {
        target_patient_id: patientId,
        target_from_hospital_id: fromHospitalId,
        target_from_doctor_id: fromDoctorId,
        transfer_reason: reason.trim(),
      });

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
      className="space-y-4 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0F3D2E]">
            <ArrowRightLeft className="size-5 text-[#1F8A5B]" aria-hidden="true" />
            <h3 className="text-xl font-bold">{t.transfers.requestModalTitle}</h3>
          </div>
          <p className="text-sm font-mono text-[#1F8A5B]">{universalId}</p>
          <p className="text-base text-[#2A5C4A]">{t.transfers.requestModalHint}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <X aria-hidden="true" />
          <span>{t.common.cancel}</span>
        </Button>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor={`transfer-hosp-${patientId}`}>
            {t.transfers.previousHospitalLabel}
          </Label>
          <select
            id={`transfer-hosp-${patientId}`}
            value={fromHospitalId}
            disabled={loadingDirectory}
            onChange={(e) => {
              setFromHospitalId(e.target.value);
              setFromDoctorId("");
            }}
            className="flex min-h-[48px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-lg text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F8A5B]"
          >
            <option value="">{t.transfers.previousHospitalPlaceholder}</option>
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} ({h.city})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`transfer-doc-${patientId}`}>
            {t.transfers.previousDoctorLabel}
          </Label>
          <select
            id={`transfer-doc-${patientId}`}
            value={fromDoctorId}
            disabled={loadingDirectory}
            onChange={(e) => setFromDoctorId(e.target.value)}
            className="flex min-h-[48px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-lg text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F8A5B]"
          >
            <option value="">{t.transfers.previousDoctorPlaceholder}</option>
            {filteredDoctors.map((d) => (
              <option key={d.doctor_id} value={d.doctor_id}>
                {d.display_name} ({d.specialty})
                {!fromHospitalId && d.hospital_name ? ` — ${d.hospital_name}` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`transfer-reason-${patientId}`}>
          {t.transfers.reasonLabel}
        </Label>
        <textarea
          id={`transfer-reason-${patientId}`}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t.transfers.reasonPlaceholder}
          className="w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-lg text-[#0F3D2E] placeholder:text-[#4D7766] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F8A5B]"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={submitting || loadingDirectory}>
          <Send aria-hidden="true" />
          <span>
            {submitting ? t.transfers.sendingTransfer : t.transfers.sendTransferButton}
          </span>
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={onCancel}>
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
