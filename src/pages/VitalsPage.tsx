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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { VitalsRechartsChart } from "@/src/components/vitals/VitalsRechartsChart";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import { vitalsSchema } from "@/src/lib/file-validation";
import type { VitalRow } from "@/src/types/database";

export function VitalsPage() {
  const { t } = useTranslation();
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
      await fetchVitals();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    await supabase.from("vitals").delete().eq("id", id);
    await fetchVitals();
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.vitals.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.vitals.pageSubtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loadingPatients) {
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

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<Activity className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <Button asChild size="lg">
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="secondary">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.nav.register}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!activePatient) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <Button asChild size="lg">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.vitals.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.vitals.pageSubtitle}</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/app/records">
            <ArrowLeft aria-hidden="true" />
            <span>{t.vitals.backToRecords}</span>
          </Link>
        </Button>
      </div>

      {patients.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="vitals-patient-select" className="mb-0">
            {t.healthCard.selectCardLabel}:
          </Label>
          <select
            id="vitals-patient-select"
            value={activePatient.id}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="min-h-[48px] rounded-xl border border-[#B8DEC9] bg-white px-4 py-2 text-base font-semibold text-[#0F3D2E]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </div>
      )}

      {errorMessage && (
        <KindError title={t.common.needHelp} description={errorMessage} />
      )}

      {/* Simple Vitals Form */}
      <Card>
        <CardHeader>
          <CardTitle>{t.vitals.formTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vital-date">{t.vitals.dateLabel}</Label>
                <Input
                  id="vital-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vital-sys">{t.vitals.bpSystolicLabel}</Label>
                <Input
                  id="vital-sys"
                  type="number"
                  min={40}
                  max={300}
                  value={bpSystolic}
                  onChange={(e) => setBpSystolic(e.target.value)}
                  placeholder="120"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vital-dia">{t.vitals.bpDiastolicLabel}</Label>
                <Input
                  id="vital-dia"
                  type="number"
                  min={20}
                  max={200}
                  value={bpDiastolic}
                  onChange={(e) => setBpDiastolic(e.target.value)}
                  placeholder="80"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="vital-pulse">{t.vitals.pulseLabel}</Label>
                <Input
                  id="vital-pulse"
                  type="number"
                  min={20}
                  max={250}
                  value={pulse}
                  onChange={(e) => setPulse(e.target.value)}
                  placeholder="72"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vital-temp">{t.vitals.temperatureLabel}</Label>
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="vital-height">{t.vitals.heightLabel}</Label>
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="vital-weight">{t.vitals.weightLabel}</Label>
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
              </div>
            </div>

            <Button type="submit" size="lg" disabled={saving}>
              <Plus aria-hidden="true" />
              <span>
                {saving ? t.vitals.savingButton : t.vitals.saveButton}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Small Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>{t.vitals.chartTitle}</CardTitle>
          <p className="text-base text-[#2A5C4A]">{t.vitals.chartSubtitle}</p>
        </CardHeader>
        <CardContent>
          <VitalsRechartsChart
            rows={rows}
            emptyLabel={t.vitals.chartEmpty}
            bpLabel={t.vitals.bpLabel}
            pulseLabel={t.vitals.pulseLabel}
          />
        </CardContent>
      </Card>

      {/* Saved Readings */}
      {loadingRows ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Activity className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.vitals.emptyTitle}
          description={t.vitals.emptyBody}
        />
      ) : (
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-[#0F3D2E]">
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
                  <div className="space-y-1">
                    <p className="text-base font-bold text-[#0F3D2E] tabular-nums">
                      {row.date}
                    </p>
                    <p className="text-base text-[#2A5C4A] tabular-nums">
                      {parts.join(" · ")}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleDelete(row.id)}
                  >
                    <Trash2 aria-hidden="true" />
                    <span>{t.common.remove}</span>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
