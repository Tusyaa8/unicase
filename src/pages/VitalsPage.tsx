import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CreditCard,
  LogIn,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { VitalsRechartsChart } from "@/src/components/vitals/VitalsRechartsChart";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import { vitalsSchema } from "@/src/lib/file-validation";
import type { VitalRow } from "@/src/types/database";

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

export function VitalsPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const {
    isConfigured,
    user,
    authLoading,
    loading: loadingPatients,
    patients,
    activePatient,
    setSelectedPatientId,
  } = useActivePatient();

  const [rows, setRows] = useState<VitalRow[]>([]);
  const [loadingRows, setLoadingRows] = useState(false);

  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bpSystolic, setBpSystolic] = useState("");
  const [bpDiastolic, setBpDiastolic] = useState("");
  const [pulse, setPulse] = useState("");
  const [temperature, setTemperature] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteRow, setConfirmDeleteRow] = useState<VitalRow | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchVitals = useCallback(async () => {
    if (!supabase || !user || !activePatient) return;
    setLoadingRows(true);
    try {
      const { data } = await supabase
        .from("vitals")
        .select("*")
        .eq("patient_id", activePatient.id)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });
      setRows((data as VitalRow[]) ?? []);
    } finally {
      setLoadingRows(false);
    }
  }, [user, activePatient]);

  useEffect(() => {
    if (isConfigured && user && activePatient) {
      void fetchVitals();
    } else {
      setRows([]);
    }
  }, [isConfigured, user, activePatient, fetchVitals]);

  const toNullableNum = (raw: string): number | null | "invalid" => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const val = Number(trimmed);
    return Number.isNaN(val) ? "invalid" : val;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const sys = toNullableNum(bpSystolic);
    const dia = toNullableNum(bpDiastolic);
    const pul = toNullableNum(pulse);
    const temp = toNullableNum(temperature);
    const ht = toNullableNum(heightCm);
    const wt = toNullableNum(weightKg);

    if (
      sys === "invalid" ||
      dia === "invalid" ||
      pul === "invalid" ||
      temp === "invalid" ||
      ht === "invalid" ||
      wt === "invalid"
    ) {
      setErrorMessage(t.vitals.errorOutOfRange);
      return;
    }

    if (
      sys === null &&
      dia === null &&
      pul === null &&
      temp === null &&
      ht === null &&
      wt === null
    ) {
      setErrorMessage(t.vitals.errorAtLeastOne);
      return;
    }

    const parsed = vitalsSchema.safeParse({
      date,
      bpSystolic: sys,
      bpDiastolic: dia,
      pulse: pul,
      temperature: temp,
      heightCm: ht,
      weightKg: wt,
    });

    if (!parsed.success) {
      setErrorMessage(t.vitals.errorOutOfRange);
      return;
    }

    if (!supabase || !user || !activePatient) return;

    setSaving(true);
    try {
      const { data: inserted, error } = await supabase
        .from("vitals")
        .insert({
          patient_id: activePatient.id,
          date: parsed.data.date,
          bp_systolic: parsed.data.bpSystolic,
          bp_diastolic: parsed.data.bpDiastolic,
          pulse: parsed.data.pulse,
          temperature: parsed.data.temperature,
          height_cm: parsed.data.heightCm,
          weight_kg: parsed.data.weightKg,
          recorded_by: user.id,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        setErrorMessage(t.vitals.errorSave);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: activePatient.id,
        action: "vitals_recorded",
        details: { vital_id: inserted.id },
      });

      setBpSystolic("");
      setBpDiastolic("");
      setPulse("");
      setTemperature("");
      setHeightCm("");
      setWeightKg("");
      showToast(t.vitals.saveButton, "success");
      await fetchVitals();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!supabase || !confirmDeleteRow) return;
    setDeleting(true);
    try {
      await supabase.from("vitals").delete().eq("id", confirmDeleteRow.id);
      setConfirmDeleteRow(null);
      showToast(t.common.remove, "info");
      await fetchVitals();
    } finally {
      setDeleting(false);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.vitals.pageTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.vitals.pageSubtitle}
          </p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingPatients) {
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

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Activity className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <BigButton asChild>
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.nav.register}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!activePatient) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <BigButton asChild>
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="space-y-2 min-w-0 flex-1">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.vitals.pageTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.vitals.pageSubtitle}
          </p>
        </div>
        <BigButton asChild variant="outline">
          <Link to="/app/records">
            <ArrowLeft aria-hidden="true" />
            <span>{t.vitals.backToRecords}</span>
          </Link>
        </BigButton>
      </div>

      {patients.length > 1 && (
        <FormField id="vitals-patient-select" label={t.healthCard.selectCardLabel}>
          <select
            id="vitals-patient-select"
            value={activePatient.id}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className={selectClasses}
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </FormField>
      )}

      {errorMessage && (
        <KindError title={t.common.needHelp} description={errorMessage} />
      )}

      {/* Simple One-Column Vitals Form */}
      <InfoCard title={t.vitals.formTitle}>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <FormField id="vital-date" label={t.vitals.dateLabel} required>
            <Input
              id="vital-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </FormField>

          <FormField id="vital-sys" label={t.vitals.bpSystolicLabel}>
            <Input
              id="vital-sys"
              type="number"
              min={40}
              max={300}
              value={bpSystolic}
              onChange={(e) => setBpSystolic(e.target.value)}
              placeholder="120"
            />
          </FormField>

          <FormField id="vital-dia" label={t.vitals.bpDiastolicLabel}>
            <Input
              id="vital-dia"
              type="number"
              min={20}
              max={200}
              value={bpDiastolic}
              onChange={(e) => setBpDiastolic(e.target.value)}
              placeholder="80"
            />
          </FormField>

          <FormField id="vital-pulse" label={t.vitals.pulseLabel}>
            <Input
              id="vital-pulse"
              type="number"
              min={20}
              max={250}
              value={pulse}
              onChange={(e) => setPulse(e.target.value)}
              placeholder="72"
            />
          </FormField>

          <FormField id="vital-temp" label={t.vitals.temperatureLabel}>
            <Input
              id="vital-temp"
              type="number"
              step="0.1"
              min={30}
              max={45}
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              placeholder="36.8"
            />
          </FormField>

          <FormField id="vital-height" label={t.vitals.heightLabel}>
            <Input
              id="vital-height"
              type="number"
              step="0.1"
              min={30}
              max={250}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="165"
            />
          </FormField>

          <FormField id="vital-weight" label={t.vitals.weightLabel}>
            <Input
              id="vital-weight"
              type="number"
              step="0.1"
              min={1}
              max={300}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="64"
            />
          </FormField>

          <BigButton type="submit" disabled={saving}>
            <Plus aria-hidden="true" />
            <span>
              {saving ? t.vitals.savingButton : t.vitals.saveButton}
            </span>
          </BigButton>
        </form>
      </InfoCard>

      {/* Small Trend Chart */}
      <InfoCard
        title={t.vitals.chartTitle}
        description={t.vitals.chartSubtitle}
      >
        <VitalsRechartsChart
          rows={rows}
          emptyLabel={t.vitals.chartEmpty}
          bpLabel={t.vitals.bpLabel}
          pulseLabel={t.vitals.pulseLabel}
        />
      </InfoCard>

      {/* Saved Readings */}
      {loadingRows ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Activity className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.vitals.emptyTitle}
          description={t.vitals.emptyBody}
        />
      ) : (
        <div className="space-y-3">
          <h2 className="text-[1.3rem] font-bold text-[#0B2E22]">
            {t.vitals.historyTitle}
          </h2>
          {rows.map((row) => {
            const parts: string[] = [];
            if (row.bp_systolic !== null || row.bp_diastolic !== null) {
              parts.push(
                `${t.vitals.bpLabel}: ${row.bp_systolic ?? "-"}/${row.bp_diastolic ?? "-"}`
              );
            }
            if (row.pulse !== null) {
              parts.push(`${row.pulse} ${t.vitals.pulseUnit}`);
            }
            if (row.temperature !== null) {
              parts.push(`${row.temperature} ${t.vitals.tempUnit}`);
            }
            if (row.height_cm !== null) {
              parts.push(`${row.height_cm} ${t.vitals.heightUnit}`);
            }
            if (row.weight_kg !== null) {
              parts.push(`${row.weight_kg} ${t.vitals.weightUnit}`);
            }

            return (
              <Card key={row.id}>
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-[1.05rem] font-bold text-[#0B2E22] tabular-nums break-words">
                      {row.date}
                    </p>
                    <p className="text-[1rem] text-[#1B4838] tabular-nums break-words">
                      {parts.join(" · ")}
                    </p>
                  </div>
                  <BigButton
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmDeleteRow(row)}
                  >
                    <Trash2 aria-hidden="true" />
                    <span>{t.common.remove}</span>
                  </BigButton>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteRow)}
        description={t.confirmDialog.removeRowBody}
        confirmLabel={t.common.remove}
        cancelLabel={t.common.cancel}
        busy={deleting}
        onConfirm={() => void handleDeleteConfirmed()}
        onCancel={() => setConfirmDeleteRow(null)}
      />
    </PageContainer>
  );
}
