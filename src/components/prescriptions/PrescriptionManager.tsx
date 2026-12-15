import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  ExternalLink,
  FileText,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { Input } from "@/src/components/ui/input";
import { FormField } from "@/src/components/ui/form-field";
import { KindError } from "@/src/components/ui/kind-error";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { useToast } from "@/src/components/ui/toast";
import { Code128Barcode } from "@/src/components/prescriptions/Code128Barcode";
import { buildPrescriptionPath } from "@/src/lib/prescription-token";
import { supabase } from "@/src/lib/supabase";
import { useTranslation } from "@/src/i18n/LanguageContext";
import type {
  PrescriptionItemInput,
  PrescriptionRow,
} from "@/src/types/database";

interface PrescriptionManagerProps {
  patientId: string;
  patientName?: string;
  mode: "doctor" | "patient";
  onChanged?: () => void;
}

function emptyMedicineRow(): PrescriptionItemInput {
  return {
    medicine: "",
    strength: "",
    dose: "",
    frequency: "",
    duration: "",
    instructions: "",
  };
}

export function PrescriptionManager({
  patientId,
  patientName,
  mode,
  onChanged,
}: PrescriptionManagerProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const [prescriptions, setPrescriptions] = useState<PrescriptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Doctor prescription composer state
  const [diagnosis, setDiagnosis] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PrescriptionItemInput[]>([emptyMedicineRow()]);
  const [saving, setSaving] = useState(false);

  const [disablingId, setDisablingId] = useState<string | null>(null);
  const [confirmDisableId, setConfirmDisableId] = useState<string | null>(null);
  const [confirmRemoveRowIndex, setConfirmRemoveRowIndex] = useState<number | null>(
    null
  );
  const [printingId, setPrintingId] = useState<string | null>(null);

  const loadPrescriptions = useCallback(async () => {
    const client = supabase;
    if (!client || !patientId) return;
    setLoading(true);
    try {
      const { data, error } = await client
        .from("prescriptions")
        .select("*, prescription_items(*)")
        .eq("patient_id", patientId)
        .order("issued_at", { ascending: false });

      if (!error && data) {
        const normalized = (data as PrescriptionRow[]).map((rx) => ({
          ...rx,
          prescription_items: [...(rx.prescription_items ?? [])].sort(
            (a, b) => a.sort_order - b.sort_order
          ),
        }));
        setPrescriptions(normalized);
      }
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    void loadPrescriptions();
  }, [loadPrescriptions]);

  const updateItemField = (
    index: number,
    field: keyof PrescriptionItemInput,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, emptyMedicineRow()]);
  };

  const confirmRemoveItemRow = () => {
    if (confirmRemoveRowIndex === null) return;
    const idx = confirmRemoveRowIndex;
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
    setConfirmRemoveRowIndex(null);
  };

  const handleIssuePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = supabase;
    if (!client) return;

    setErrorMsg(null);

    const cleanedItems = items
      .map((item) => ({
        medicine: item.medicine.trim(),
        strength: item.strength?.trim() || "",
        dose: item.dose?.trim() || "",
        frequency: item.frequency?.trim() || "",
        duration: item.duration?.trim() || "",
        instructions: item.instructions?.trim() || "",
      }))
      .filter((item) => item.medicine.length > 0);

    if (cleanedItems.length === 0) {
      setErrorMsg(t.prescriptions.validationError);
      return;
    }

    setSaving(true);
    try {
      const { error } = await client.rpc("create_doctor_prescription", {
        target_patient_id: patientId,
        diagnosis_text: diagnosis.trim() || null,
        notes_text: notes.trim() || null,
        expiry_date: expiryDate || null,
        items: cleanedItems,
      });

      if (error) {
        setErrorMsg(t.prescriptions.saveError);
        return;
      }

      setDiagnosis("");
      setExpiryDate("");
      setNotes("");
      setItems([emptyMedicineRow()]);
      showToast(t.prescriptions.issuedSuccess, "success");
      await loadPrescriptions();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  };

  const handleDisableConfirmed = async () => {
    const client = supabase;
    if (!client || !confirmDisableId) return;
    const rxId = confirmDisableId;
    setDisablingId(rxId);
    setErrorMsg(null);
    try {
      const { error } = await client.rpc("disable_prescription", {
        target_prescription_id: rxId,
        next_status: "disabled",
      });
      if (error) {
        setErrorMsg(t.prescriptions.saveError);
        return;
      }
      setConfirmDisableId(null);
      showToast(t.prescriptions.disabledSuccess, "info");
      await loadPrescriptions();
      onChanged?.();
    } finally {
      setDisablingId(null);
    }
  };

  const handlePrint = (rxId: string) => {
    setPrintingId(rxId);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setPrintingId(null), 200);
    }, 60);
  };

  const formatDate = (value: string | null | undefined) => {
    if (!value) return "";
    return value.slice(0, 10);
  };

  const isExpiredRow = (rx: PrescriptionRow) => {
    if (rx.status === "expired") return true;
    if (!rx.expires_at) return false;
    const today = new Date().toISOString().slice(0, 10);
    return rx.expires_at < today;
  };

  if (mode === "patient" && !loading && prescriptions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6 min-w-0">
      <ConfirmDialog
        open={confirmDisableId !== null}
        description={t.confirmDialog.disableRxBody}
        confirmLabel={t.prescriptions.disableButton}
        busy={disablingId !== null}
        onConfirm={() => void handleDisableConfirmed()}
        onCancel={() => setConfirmDisableId(null)}
      />

      <ConfirmDialog
        open={confirmRemoveRowIndex !== null}
        description={t.confirmDialog.removeRowBody}
        confirmLabel={t.prescriptions.removeRowButton}
        onConfirm={confirmRemoveItemRow}
        onCancel={() => setConfirmRemoveRowIndex(null)}
      />

      {errorMsg && (
        <div className="no-print">
          <KindError title={t.common.needHelp} description={errorMsg} />
        </div>
      )}

      {/* Doctor: Create structured prescription with Code128 barcode */}
      {mode === "doctor" && (
        <InfoCard
          highlighted
          className="no-print"
          icon={<FileText className="size-6 shrink-0 text-[#17724B]" aria-hidden="true" />}
          title={t.prescriptions.createTitle}
          description={t.prescriptions.sectionSubtitle}
        >
          <form onSubmit={handleIssuePrescription} className="space-y-5">
            <div className="space-y-4">
              <FormField
                id="rx-diagnosis"
                label={t.prescriptions.diagnosisLabel}
                optionalText={t.common.optional}
              >
                <Input
                  id="rx-diagnosis"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder={t.prescriptions.diagnosisPlaceholder}
                />
              </FormField>

              <FormField
                id="rx-expiry"
                label={t.prescriptions.expiryLabel}
                optionalText={t.common.optional}
              >
                <Input
                  id="rx-expiry"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </FormField>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[1.15rem] font-bold text-[#0B2E22]">
                  {t.prescriptions.medicinesHeading}
                </h3>
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={addItemRow}
                >
                  <Plus aria-hidden="true" />
                  <span>{t.prescriptions.addRowButton}</span>
                </BigButton>
              </div>

              <div className="space-y-4">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 sm:p-5 space-y-4 min-w-0"
                  >
                    <div className="space-y-4">
                      <FormField
                        id={`rx-med-${idx}`}
                        label={t.prescriptions.medicineNameLabel}
                        required={idx === 0}
                      >
                        <Input
                          id={`rx-med-${idx}`}
                          value={item.medicine}
                          onChange={(e) =>
                            updateItemField(idx, "medicine", e.target.value)
                          }
                          placeholder={t.prescriptions.medicineNamePlaceholder}
                          required={idx === 0}
                        />
                      </FormField>

                      <FormField
                        id={`rx-str-${idx}`}
                        label={t.prescriptions.strengthLabel}
                      >
                        <Input
                          id={`rx-str-${idx}`}
                          value={item.strength ?? ""}
                          onChange={(e) =>
                            updateItemField(idx, "strength", e.target.value)
                          }
                          placeholder={t.prescriptions.strengthPlaceholder}
                        />
                      </FormField>

                      <FormField
                        id={`rx-dose-${idx}`}
                        label={t.prescriptions.doseLabel}
                      >
                        <Input
                          id={`rx-dose-${idx}`}
                          value={item.dose ?? ""}
                          onChange={(e) =>
                            updateItemField(idx, "dose", e.target.value)
                          }
                          placeholder={t.prescriptions.dosePlaceholder}
                        />
                      </FormField>

                      <FormField
                        id={`rx-freq-${idx}`}
                        label={t.prescriptions.frequencyLabel}
                      >
                        <Input
                          id={`rx-freq-${idx}`}
                          value={item.frequency ?? ""}
                          onChange={(e) =>
                            updateItemField(idx, "frequency", e.target.value)
                          }
                          placeholder={t.prescriptions.frequencyPlaceholder}
                        />
                      </FormField>

                      <FormField
                        id={`rx-dur-${idx}`}
                        label={t.prescriptions.durationLabel}
                      >
                        <Input
                          id={`rx-dur-${idx}`}
                          value={item.duration ?? ""}
                          onChange={(e) =>
                            updateItemField(idx, "duration", e.target.value)
                          }
                          placeholder={t.prescriptions.durationPlaceholder}
                        />
                      </FormField>

                      <FormField
                        id={`rx-inst-${idx}`}
                        label={t.prescriptions.instructionsLabel}
                      >
                        <Input
                          id={`rx-inst-${idx}`}
                          value={item.instructions ?? ""}
                          onChange={(e) =>
                            updateItemField(idx, "instructions", e.target.value)
                          }
                          placeholder={t.prescriptions.instructionsPlaceholder}
                        />
                      </FormField>
                    </div>

                    {items.length > 1 && (
                      <div className="pt-1">
                        <BigButton
                          type="button"
                          variant="coral"
                          onClick={() => setConfirmRemoveRowIndex(idx)}
                        >
                          <Trash2 aria-hidden="true" />
                          <span>{t.prescriptions.removeRowButton}</span>
                        </BigButton>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <FormField
              id="rx-notes"
              label={t.prescriptions.notesLabel}
              optionalText={t.common.optional}
            >
              <textarea
                id="rx-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.prescriptions.notesPlaceholder}
                className="flex w-full min-h-[88px] rounded-xl border-2 border-[#75B090] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] placeholder:text-[#3A6856]"
              />
            </FormField>

            <BigButton type="submit" disabled={saving}>
              <FileText aria-hidden="true" />
              <span>
                {saving
                  ? t.prescriptions.issuingButton
                  : t.prescriptions.issueButton}
              </span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {/* List of issued structured prescriptions */}
      <section className="space-y-4 min-w-0">
        <div className="no-print space-y-1">
          <h3 className="text-[1.4rem] sm:text-[1.6rem] font-bold text-[#0B2E22]">
            {mode === "patient"
              ? t.prescriptions.patientListTitle
              : t.prescriptions.sectionTitle}
          </h3>
          {mode === "patient" && (
            <p className="text-[1rem] text-[#1B4838]">
              {t.prescriptions.patientListSubtitle}
            </p>
          )}
        </div>

        {loading ? (
          <InfoCard className="no-print">
            <p className="py-2 text-center text-[1rem] text-[#1B4838]">
              {t.common.loading}
            </p>
          </InfoCard>
        ) : prescriptions.length === 0 ? (
          <InfoCard className="no-print">
            <p className="py-2 text-center text-[1rem] text-[#1B4838]">
              {t.prescriptions.emptyTitle}
            </p>
          </InfoCard>
        ) : (
          <div className="space-y-5">
            {prescriptions.map((rx) => {
              const expired = isExpiredRow(rx);
              const disabled = rx.status === "disabled";
              const isActive = !disabled && !expired;
              const rxPath = buildPrescriptionPath(rx.token);
              const hideWhenOtherPrints =
                printingId !== null && printingId !== rx.id
                  ? "no-print"
                  : "print-card";
              const rxItems = rx.prescription_items ?? [];

              return (
                <InfoCard
                  key={rx.id}
                  className={`${hideWhenOtherPrints} ${
                    isActive
                      ? "border-[#75B090]"
                      : "border-[#D98A7C] opacity-95"
                  }`}
                  contentClassName="space-y-5"
                >
                  {/* Header row */}
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b-2 border-[#D5EDE0] pb-4 min-w-0">
                    <div className="min-w-0 flex-1 space-y-1">
                      {rx.hospital_name && (
                        <p className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
                          {rx.hospital_name}
                          {rx.hospital_city ? ` · ${rx.hospital_city}` : ""}
                        </p>
                      )}
                      <p className="text-[1rem] font-semibold text-[#17724B] break-words">
                        {rx.doctor_name} · {t.prescriptions.regNoLabel}:{" "}
                        <span className="font-mono">{rx.doctor_registration_no}</span>
                      </p>
                      {patientName && (
                        <p className="text-[1rem] font-semibold text-[#0B2E22] break-words">
                          {t.publicRx.patientHeading}: {patientName}
                        </p>
                      )}
                      <p className="text-[0.9rem] text-[#1B4838] tabular-nums">
                        {t.prescriptions.issuedOnLabel}: {formatDate(rx.issued_at)}
                        {rx.expires_at
                          ? ` · ${t.prescriptions.validUntilLabel}: ${formatDate(
                              rx.expires_at
                            )}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                      <span
                        className={`rounded-xl border px-3.5 py-1.5 text-[0.9rem] font-bold ${
                          isActive
                            ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                            : "border-[#B5301B] bg-[#FDF1EE] text-[#B5301B]"
                        }`}
                      >
                        {disabled
                          ? t.prescriptions.statusDisabled
                          : expired
                            ? t.prescriptions.statusExpired
                            : t.prescriptions.statusActive}
                      </span>
                    </div>
                  </div>

                  {rx.diagnosis && (
                    <p className="text-[1rem] text-[#0B2E22] break-words">
                      <span className="font-bold">
                        {t.publicRx.diagnosisLabel}:{" "}
                      </span>
                      {rx.diagnosis}
                    </p>
                  )}

                  {/* Mobile stacked cards below 768px */}
                  <div className="md:hidden space-y-3">
                    {rxItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border-2 border-[#75B090] bg-[#FAFDFB] p-4 space-y-2 text-[#0B2E22] min-w-0"
                      >
                        <p className="text-[1.1rem] font-bold break-words">
                          {item.medicine}
                        </p>
                        <dl className="space-y-1.5 text-[0.95rem]">
                          <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                            <dt className="font-semibold text-[#1B4838]">
                              {t.publicRx.colStrength}
                            </dt>
                            <dd className="font-semibold break-words">
                              {item.strength || "—"}
                            </dd>
                          </div>
                          <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                            <dt className="font-semibold text-[#1B4838]">
                              {t.publicRx.colDose}
                            </dt>
                            <dd className="font-semibold break-words">
                              {item.dose || "—"}
                            </dd>
                          </div>
                          <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                            <dt className="font-semibold text-[#1B4838]">
                              {t.publicRx.colFrequency}
                            </dt>
                            <dd className="font-semibold break-words">
                              {item.frequency || "—"}
                            </dd>
                          </div>
                          <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                            <dt className="font-semibold text-[#1B4838]">
                              {t.publicRx.colDuration}
                            </dt>
                            <dd className="font-semibold break-words">
                              {item.duration || "—"}
                            </dd>
                          </div>
                          {item.instructions && (
                            <div className="border-t border-[#D5EDE0] pt-1.5 space-y-0.5">
                              <dt className="font-semibold text-[#1B4838]">
                                {t.publicRx.colInstructions}
                              </dt>
                              <dd className="break-words">{item.instructions}</dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    ))}
                  </div>

                  {/* Desktop structured medicines table (768px+) */}
                  <div className="hidden md:block rounded-xl border-2 border-[#75B090] overflow-x-auto">
                    <table className="w-full text-left text-[0.95rem] border-collapse">
                      <thead>
                        <tr className="bg-[#EAF6EF] text-[#0B2E22] font-bold">
                          <th className="px-4 py-3">{t.publicRx.colMedicine}</th>
                          <th className="px-4 py-3">{t.publicRx.colStrength}</th>
                          <th className="px-4 py-3">{t.publicRx.colDose}</th>
                          <th className="px-4 py-3">{t.publicRx.colFrequency}</th>
                          <th className="px-4 py-3">{t.publicRx.colDuration}</th>
                          <th className="px-4 py-3">
                            {t.publicRx.colInstructions}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rxItems.map((item) => (
                          <tr
                            key={item.id}
                            className="border-t border-[#B5DEC8] text-[#0B2E22]"
                          >
                            <td className="px-4 py-3 font-bold break-words">
                              {item.medicine}
                            </td>
                            <td className="px-4 py-3">{item.strength || "—"}</td>
                            <td className="px-4 py-3">{item.dose || "—"}</td>
                            <td className="px-4 py-3">{item.frequency || "—"}</td>
                            <td className="px-4 py-3">{item.duration || "—"}</td>
                            <td className="px-4 py-3">
                              {item.instructions || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {rx.notes && (
                    <p className="rounded-xl border border-[#75B090] bg-[#EAF6EF] px-4 py-3 text-[1rem] text-[#0B2E22] break-words">
                      <span className="font-bold">{t.publicRx.notesLabel}: </span>
                      {rx.notes}
                    </p>
                  )}

                  {/* Printable Code128 Barcode encoding /rx/<token> */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-3 border-t-2 border-[#D5EDE0] min-w-0">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-[0.9rem] font-semibold text-[#1B4838]">
                        {t.prescriptions.barcodeCaption}
                      </p>
                      <Code128Barcode value={rxPath} />
                    </div>

                    <div className="no-print flex flex-col sm:flex-row flex-wrap gap-3">
                      <BigButton
                        type="button"
                        variant="outline"
                        onClick={() => handlePrint(rx.id)}
                      >
                        <Printer aria-hidden="true" />
                        <span>{t.prescriptions.printButton}</span>
                      </BigButton>

                      {isActive && (
                        <BigButton asChild variant="outline">
                          <Link to={rxPath}>
                            <ExternalLink aria-hidden="true" />
                            <span>{t.prescriptions.openPublicLink}</span>
                          </Link>
                        </BigButton>
                      )}

                      {isActive && (
                        <BigButton
                          type="button"
                          variant="coral"
                          disabled={disablingId === rx.id}
                          onClick={() => setConfirmDisableId(rx.id)}
                        >
                          <Ban aria-hidden="true" />
                          <span>
                            {disablingId === rx.id
                              ? t.prescriptions.disablingButton
                              : t.prescriptions.disableButton}
                          </span>
                        </BigButton>
                      )}
                    </div>
                  </div>
                </InfoCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
