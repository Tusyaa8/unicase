import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { KindError } from "@/src/components/ui/kind-error";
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

  const [prescriptions, setPrescriptions] = useState<PrescriptionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Doctor prescription composer state
  const [diagnosis, setDiagnosis] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PrescriptionItemInput[]>([emptyMedicineRow()]);
  const [saving, setSaving] = useState(false);

  const [disablingId, setDisablingId] = useState<string | null>(null);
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

  const removeItemRow = (index: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleIssuePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = supabase;
    if (!client) return;

    setErrorMsg(null);
    setSuccessMsg(null);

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
      setSuccessMsg(t.prescriptions.issuedSuccess);
      await loadPrescriptions();
      onChanged?.();
    } finally {
      setSaving(false);
    }
  };

  const handleDisable = async (rxId: string) => {
    const client = supabase;
    if (!client) return;
    setDisablingId(rxId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const { error } = await client.rpc("disable_prescription", {
        target_prescription_id: rxId,
        next_status: "disabled",
      });
      if (error) {
        setErrorMsg(t.prescriptions.saveError);
        return;
      }
      setSuccessMsg(t.prescriptions.disabledSuccess);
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
    <div className="space-y-6">
      {errorMsg && (
        <div className="no-print">
          <KindError title={t.common.needHelp} description={errorMsg} />
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="no-print flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
        >
          <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Doctor: Create structured prescription with Code128 barcode */}
      {mode === "doctor" && (
        <Card className="no-print border-2 border-[#1F8A5B]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-5 text-[#1F8A5B]" aria-hidden="true" />
              <span>{t.prescriptions.createTitle}</span>
            </CardTitle>
            <p className="text-base text-[#2A5C4A]">
              {t.prescriptions.sectionSubtitle}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleIssuePrescription} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="rx-diagnosis">
                    {t.prescriptions.diagnosisLabel}
                  </Label>
                  <Input
                    id="rx-diagnosis"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder={t.prescriptions.diagnosisPlaceholder}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rx-expiry">
                    {t.prescriptions.expiryLabel}
                  </Label>
                  <Input
                    id="rx-expiry"
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="mb-0 text-lg font-bold text-[#0F3D2E]">
                    {t.prescriptions.medicinesHeading}
                  </Label>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={addItemRow}
                  >
                    <Plus aria-hidden="true" />
                    <span>{t.prescriptions.addRowButton}</span>
                  </Button>
                </div>

                <div className="space-y-4">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label htmlFor={`rx-med-${idx}`}>
                            {t.prescriptions.medicineNameLabel}
                          </Label>
                          <Input
                            id={`rx-med-${idx}`}
                            value={item.medicine}
                            onChange={(e) =>
                              updateItemField(idx, "medicine", e.target.value)
                            }
                            placeholder={t.prescriptions.medicineNamePlaceholder}
                            required={idx === 0}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`rx-str-${idx}`}>
                            {t.prescriptions.strengthLabel}
                          </Label>
                          <Input
                            id={`rx-str-${idx}`}
                            value={item.strength ?? ""}
                            onChange={(e) =>
                              updateItemField(idx, "strength", e.target.value)
                            }
                            placeholder={t.prescriptions.strengthPlaceholder}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`rx-dose-${idx}`}>
                            {t.prescriptions.doseLabel}
                          </Label>
                          <Input
                            id={`rx-dose-${idx}`}
                            value={item.dose ?? ""}
                            onChange={(e) =>
                              updateItemField(idx, "dose", e.target.value)
                            }
                            placeholder={t.prescriptions.dosePlaceholder}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`rx-freq-${idx}`}>
                            {t.prescriptions.frequencyLabel}
                          </Label>
                          <Input
                            id={`rx-freq-${idx}`}
                            value={item.frequency ?? ""}
                            onChange={(e) =>
                              updateItemField(idx, "frequency", e.target.value)
                            }
                            placeholder={t.prescriptions.frequencyPlaceholder}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`rx-dur-${idx}`}>
                            {t.prescriptions.durationLabel}
                          </Label>
                          <Input
                            id={`rx-dur-${idx}`}
                            value={item.duration ?? ""}
                            onChange={(e) =>
                              updateItemField(idx, "duration", e.target.value)
                            }
                            placeholder={t.prescriptions.durationPlaceholder}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor={`rx-inst-${idx}`}>
                            {t.prescriptions.instructionsLabel}
                          </Label>
                          <Input
                            id={`rx-inst-${idx}`}
                            value={item.instructions ?? ""}
                            onChange={(e) =>
                              updateItemField(idx, "instructions", e.target.value)
                            }
                            placeholder={t.prescriptions.instructionsPlaceholder}
                          />
                        </div>
                      </div>

                      {items.length > 1 && (
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItemRow(idx)}
                          >
                            <Trash2 aria-hidden="true" />
                            <span>{t.prescriptions.removeRowButton}</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="rx-notes">{t.prescriptions.notesLabel}</Label>
                <textarea
                  id="rx-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.prescriptions.notesPlaceholder}
                  className="flex w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F8A5B]"
                />
              </div>

              <Button type="submit" size="lg" disabled={saving}>
                <FileText aria-hidden="true" />
                <span>
                  {saving
                    ? t.prescriptions.issuingButton
                    : t.prescriptions.issueButton}
                </span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* List of issued structured prescriptions (doctor or patient) */}
      <section className="space-y-4">
        <div className="no-print space-y-1">
          <h3 className="text-xl sm:text-2xl font-bold text-[#0F3D2E]">
            {mode === "patient"
              ? t.prescriptions.patientListTitle
              : t.prescriptions.sectionTitle}
          </h3>
          {mode === "patient" && (
            <p className="text-base text-[#2A5C4A]">
              {t.prescriptions.patientListSubtitle}
            </p>
          )}
        </div>

        {loading ? (
          <Card className="no-print">
            <CardContent className="p-6 text-center text-base text-[#2A5C4A]">
              {t.common.loading}
            </CardContent>
          </Card>
        ) : prescriptions.length === 0 ? (
          <Card className="no-print">
            <CardContent className="p-6 text-center text-base text-[#2A5C4A]">
              {t.prescriptions.emptyTitle}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {prescriptions.map((rx) => {
              const expired = isExpiredRow(rx);
              const disabled = rx.status === "disabled";
              const isActive = !disabled && !expired;
              const rxPath = buildPrescriptionPath(rx.token);
              const hideWhenOtherPrints =
                printingId !== null && printingId !== rx.id ? "no-print" : "print-card";

              return (
                <Card
                  key={rx.id}
                  className={`${hideWhenOtherPrints} ${
                    isActive ? "border-[#B8DEC9]" : "border-[#EAB6AC] opacity-90"
                  }`}
                >
                  <CardContent className="p-6 space-y-5">
                    {/* Header row */}
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#CFEBDD] pb-4">
                      <div className="space-y-1">
                        {rx.hospital_name && (
                          <p className="text-lg font-bold text-[#0F3D2E]">
                            {rx.hospital_name}
                            {rx.hospital_city ? ` · ${rx.hospital_city}` : ""}
                          </p>
                        )}
                        <p className="text-base font-semibold text-[#1F8A5B]">
                          {rx.doctor_name} · {t.prescriptions.regNoLabel}:{" "}
                          <span className="font-mono">{rx.doctor_registration_no}</span>
                        </p>
                        {patientName && (
                          <p className="text-base font-semibold text-[#0F3D2E]">
                            {t.publicRx.patientHeading}: {patientName}
                          </p>
                        )}
                        <p className="text-sm text-[#2A5C4A] tabular-nums">
                          {t.prescriptions.issuedOnLabel}: {formatDate(rx.issued_at)}
                          {rx.expires_at
                            ? ` · ${t.prescriptions.validUntilLabel}: ${formatDate(
                                rx.expires_at
                              )}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-col items-start md:items-end gap-2">
                        <span
                          className={`rounded-lg px-3 py-1 text-sm font-bold ${
                            isActive
                              ? "bg-[#CFEBDD] text-[#0F3D2E]"
                              : "bg-[#FDECE8] text-[#C23B22]"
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
                      <p className="text-base text-[#0F3D2E]">
                        <span className="font-bold">
                          {t.publicRx.diagnosisLabel}:{" "}
                        </span>
                        {rx.diagnosis}
                      </p>
                    )}

                    {/* Structured medicines table */}
                    <div className="overflow-x-auto rounded-xl border border-[#B8DEC9]">
                      <table className="w-full text-left text-base border-collapse">
                        <thead>
                          <tr className="bg-[#EAF6EF] text-[#0F3D2E] text-sm font-bold">
                            <th className="px-4 py-2.5">{t.publicRx.colMedicine}</th>
                            <th className="px-4 py-2.5">{t.publicRx.colStrength}</th>
                            <th className="px-4 py-2.5">{t.publicRx.colDose}</th>
                            <th className="px-4 py-2.5">{t.publicRx.colFrequency}</th>
                            <th className="px-4 py-2.5">{t.publicRx.colDuration}</th>
                            <th className="px-4 py-2.5">
                              {t.publicRx.colInstructions}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {(rx.prescription_items ?? []).map((item) => (
                            <tr
                              key={item.id}
                              className="border-t border-[#CFEBDD] text-[#0F3D2E]"
                            >
                              <td className="px-4 py-2.5 font-bold">
                                {item.medicine}
                              </td>
                              <td className="px-4 py-2.5">{item.strength || "—"}</td>
                              <td className="px-4 py-2.5">{item.dose || "—"}</td>
                              <td className="px-4 py-2.5">
                                {item.frequency || "—"}
                              </td>
                              <td className="px-4 py-2.5">{item.duration || "—"}</td>
                              <td className="px-4 py-2.5">
                                {item.instructions || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {rx.notes && (
                      <p className="rounded-xl bg-[#EAF6EF] px-4 py-3 text-base text-[#0F3D2E]">
                        <span className="font-bold">{t.publicRx.notesLabel}: </span>
                        {rx.notes}
                      </p>
                    )}

                    {/* Printable Code128 Barcode encoding /rx/<token> */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-[#CFEBDD]">
                      <div className="space-y-1.5">
                        <p className="text-sm font-semibold text-[#2A5C4A]">
                          {t.prescriptions.barcodeCaption}
                        </p>
                        <Code128Barcode value={rxPath} />
                      </div>

                      <div className="no-print flex flex-wrap gap-3">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => handlePrint(rx.id)}
                        >
                          <Printer aria-hidden="true" />
                          <span>{t.prescriptions.printButton}</span>
                        </Button>

                        {isActive && (
                          <Button asChild variant="outline">
                            <Link to={rxPath}>
                              <ExternalLink aria-hidden="true" />
                              <span>{t.prescriptions.openPublicLink}</span>
                            </Link>
                          </Button>
                        )}

                        {isActive && (
                          <Button
                            type="button"
                            variant="coral"
                            disabled={disablingId === rx.id}
                            onClick={() => void handleDisable(rx.id)}
                          >
                            <Ban aria-hidden="true" />
                            <span>
                              {disablingId === rx.id
                                ? t.prescriptions.disablingButton
                                : t.prescriptions.disableButton}
                            </span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
