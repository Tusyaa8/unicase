import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { KindError } from "@/src/components/ui/kind-error";
import { VitalsRechartsChart } from "@/src/components/vitals/VitalsRechartsChart";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { vitalsSchema } from "@/src/lib/file-validation";
import { supabase } from "@/src/lib/supabase";
import type {
  AllergyRow,
  MedicalFileRow,
  PatientRow,
  VitalRow,
} from "@/src/types/database";

type NurseTab = "intake" | "vitals";

interface NursePatientWorkspaceProps {
  patient: PatientRow;
  nurseName?: string;
  hospitalName?: string | null;
  onBack: () => void;
}

export function NursePatientWorkspace({
  patient,
  nurseName,
  hospitalName,
  onBack,
}: NursePatientWorkspaceProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<NurseTab>("intake");
  const [showVitalsForm, setShowVitalsForm] = useState(false);

  const [allergies, setAllergies] = useState<AllergyRow[]>([]);
  const [allergyFiles, setAllergyFiles] = useState<MedicalFileRow[]>([]);
  const [vitals, setVitals] = useState<VitalRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Vitals entry form state
  const [vDate, setVDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [vBpSys, setVBpSys] = useState("");
  const [vBpDia, setVBpDia] = useState("");
  const [vPulse, setVPulse] = useState("");
  const [vTemp, setVTemp] = useState("");
  const [vWeight, setVWeight] = useState("");
  const [savingVitals, setSavingVitals] = useState(false);

  const openedLoggedForRef = useRef<string | null>(null);

  const logAccess = useCallback(
    async (
      eventAction: string,
      eventDetails: Record<string, unknown> = {}
    ) => {
      if (!supabase || !user) return;
      await supabase.rpc("log_record_access", {
        target_patient_id: patient.id,
        event_action: eventAction,
        event_details: eventDetails,
      });
    },
    [patient.id, user]
  );

  const loadNurseChartData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      // Strictly query ONLY nurse-permitted tables under active grant:
      // allergies, allergy_record files, and vitals. Never prescriptions/medicines/notes.
      const [allergiesRes, allergyFilesRes, vitalsRes] = await Promise.all([
        supabase
          .from("allergies")
          .select("*")
          .eq("patient_id", patient.id)
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("medical_files")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("patient_id", patient.id)
          .eq("category", "allergy_record")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("vitals")
          .select("*")
          .eq("patient_id", patient.id)
          .order("date", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(30),
      ]);

      setAllergies((allergiesRes.data as AllergyRow[]) ?? []);
      setAllergyFiles((allergyFilesRes.data as MedicalFileRow[]) ?? []);
      setVitals((vitalsRes.data as VitalRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, [patient.id, user]);

  useEffect(() => {
    void loadNurseChartData();
  }, [loadNurseChartData]);

  useEffect(() => {
    if (!user || openedLoggedForRef.current === patient.id) return;
    openedLoggedForRef.current = patient.id;
    void logAccess("viewed_patient_chart", { via: "nurse_workspace" });
  }, [logAccess, patient.id, user]);

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setActionError(null);
    setActionSuccess(null);

    const parsed = {
      date: vDate,
      bpSystolic: vBpSys.trim() ? Number(vBpSys) : null,
      bpDiastolic: vBpDia.trim() ? Number(vBpDia) : null,
      pulse: vPulse.trim() ? Number(vPulse) : null,
      temperature: vTemp.trim() ? Number(vTemp) : null,
      heightCm: null,
      weightKg: vWeight.trim() ? Number(vWeight) : null,
    };

    if (
      parsed.bpSystolic === null &&
      parsed.bpDiastolic === null &&
      parsed.pulse === null &&
      parsed.temperature === null &&
      parsed.weightKg === null
    ) {
      setActionError(t.vitals.errorAtLeastOne);
      return;
    }

    const valid = vitalsSchema.safeParse(parsed);
    if (!valid.success) {
      setActionError(t.vitals.errorOutOfRange);
      return;
    }

    setSavingVitals(true);
    try {
      const { error } = await supabase.from("vitals").insert({
        patient_id: patient.id,
        date: valid.data.date,
        bp_systolic: valid.data.bpSystolic,
        bp_diastolic: valid.data.bpDiastolic,
        pulse: valid.data.pulse,
        temperature: valid.data.temperature,
        weight_kg: valid.data.weightKg,
        recorded_by: user.id,
      });

      if (error) {
        setActionError(t.vitals.errorSave);
        return;
      }

      await logAccess("added_vitals", {
        date: valid.data.date,
        via: "nurse_workspace",
      });
      setVBpSys("");
      setVBpDia("");
      setVPulse("");
      setVTemp("");
      setVWeight("");
      setShowVitalsForm(false);
      setActionSuccess(t.clinicalChart.vitalsForm.savedSuccess);
      await loadNurseChartData();
    } finally {
      setSavingVitals(false);
    }
  };

  const latestVital = vitals[0] ?? null;

  const intakeChecklist = [
    t.nurse.intakeSection.checklistItems.complaint,
    t.nurse.intakeSection.checklistItems.treatments,
    t.nurse.intakeSection.checklistItems.surgeries,
    t.nurse.intakeSection.checklistItems.allergies,
    t.nurse.intakeSection.checklistItems.accidents,
    t.nurse.intakeSection.checklistItems.communicable,
    t.nurse.intakeSection.checklistItems.medicines,
  ];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          <span>{t.nurse.backToDesk}</span>
        </Button>

        <div className="inline-flex items-center gap-2 rounded-xl bg-[#CFEBDD] px-4 py-2 text-sm font-semibold text-[#0F3D2E]">
          <ShieldCheck className="size-4 text-[#1F8A5B]" aria-hidden="true" />
          <span>{t.nurse.workspaceBadge}</span>
        </div>
      </div>

      {/* Explicit Scope & No-Prescribing Guardrail Banner */}
      <div className="rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 space-y-1.5 text-[#0F3D2E]">
        <p className="text-base font-bold">
          {nurseName ? `${nurseName}${hospitalName ? ` · ${hospitalName}` : ""} — ` : ""}
          {t.nurse.limitedScopeNote}
        </p>
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#9B2915]">
          <Ban className="size-4 shrink-0" aria-hidden="true" />
          <span>{t.nurse.noPrescribeRule}</span>
        </p>
      </div>

      {/* Patient Identity + Nurse Action Bar (Vitals only) */}
      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold uppercase tracking-wide text-[#1F8A5B] tabular-nums">
                {t.healthCard.cardNumberLabel}: {patient.universal_id}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F3D2E]">
                {patient.full_name}
              </h1>
              <p className="text-base text-[#2A5C4A] tabular-nums">
                {[
                  `${t.healthCard.dobLabel}: ${patient.dob}`,
                  patient.gender
                    ? `${t.healthCard.genderLabel}: ${patient.gender}`
                    : null,
                  patient.hospitals?.name ?? null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  setActiveTab("vitals");
                  setShowVitalsForm((prev) => !prev);
                }}
              >
                <Activity aria-hidden="true" />
                <span>{t.clinicalChart.actions.addVitals}</span>
              </Button>
            </div>
          </div>

          {/* Coral Safety Strip: Allergies & Blood Group ONLY */}
          <div
            className="rounded-xl border-2 border-[#C23B22] bg-[#FDECE8] p-5 space-y-4"
            aria-label={t.clinicalChart.coralStripTitle}
          >
            <div className="flex items-center gap-2 text-[#C23B22]">
              <AlertTriangle className="size-6 shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold">
                {t.nurse.intakeSection.allergyAlertsTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-white/90 border border-[#EAB6AC] p-3.5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#C23B22]">
                  {t.clinicalChart.allergiesSection.title}
                </p>
                {allergies.length === 0 && allergyFiles.length === 0 ? (
                  <p className="text-sm text-[#0F3D2E]">
                    {t.clinicalChart.noAllergiesLabel}
                  </p>
                ) : (
                  <ul className="space-y-1 text-sm font-bold text-[#9B2915]">
                    {allergies.map((a) => (
                      <li key={a.id}>
                        {a.allergen}
                        {a.reaction ? ` (${a.reaction})` : ""}
                      </li>
                    ))}
                    {allergyFiles.map((f) => (
                      <li key={f.id}>{f.title}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl bg-white/90 border border-[#EAB6AC] p-3.5 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wide text-[#C23B22]">
                  {t.healthCard.bloodGroupLabel}
                </p>
                <p className="text-xl font-bold text-[#0F3D2E]">
                  {patient.blood_group || t.healthCard.notSet}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {actionError && (
        <KindError title={t.common.needHelp} description={actionError} />
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
        >
          <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Vitals Recording Drawer */}
      {showVitalsForm && (
        <Card className="border-2 border-[#1F8A5B]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.clinicalChart.vitalsForm.title}</CardTitle>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowVitalsForm(false)}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveVitals} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nurse-v-date">{t.vitals.dateLabel}</Label>
                  <Input
                    id="nurse-v-date"
                    type="date"
                    value={vDate}
                    onChange={(e) => setVDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nurse-v-sys">{t.vitals.bpSystolicLabel}</Label>
                  <Input
                    id="nurse-v-sys"
                    type="number"
                    value={vBpSys}
                    onChange={(e) => setVBpSys(e.target.value)}
                    placeholder="120"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nurse-v-dia">{t.vitals.bpDiastolicLabel}</Label>
                  <Input
                    id="nurse-v-dia"
                    type="number"
                    value={vBpDia}
                    onChange={(e) => setVBpDia(e.target.value)}
                    placeholder="80"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nurse-v-pulse">{t.vitals.pulseLabel}</Label>
                  <Input
                    id="nurse-v-pulse"
                    type="number"
                    value={vPulse}
                    onChange={(e) => setVPulse(e.target.value)}
                    placeholder="72"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nurse-v-temp">
                    {t.vitals.temperatureLabel}
                  </Label>
                  <Input
                    id="nurse-v-temp"
                    type="number"
                    step="0.1"
                    value={vTemp}
                    onChange={(e) => setVTemp(e.target.value)}
                    placeholder="36.8"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nurse-v-weight">{t.vitals.weightLabel}</Label>
                  <Input
                    id="nurse-v-weight"
                    type="number"
                    step="0.1"
                    value={vWeight}
                    onChange={(e) => setVWeight(e.target.value)}
                    placeholder="64"
                  />
                </div>
              </div>
              <Button type="submit" size="lg" disabled={savingVitals}>
                <Activity aria-hidden="true" />
                <span>{t.vitals.saveButton}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Strictly Two Nurse Tabs: Guided Intake & Vitals ONLY */}
      <div
        role="tablist"
        aria-label={t.nurse.title}
        className="flex flex-wrap gap-2 rounded-2xl border border-[#B8DEC9] bg-white p-2"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === "intake"}
          onClick={() => setActiveTab("intake")}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold transition-colors cursor-pointer ${
            activeTab === "intake"
              ? "bg-[#1F8A5B] text-white"
              : "text-[#0F3D2E] hover:bg-[#EAF6EF]"
          }`}
        >
          <ClipboardCheck className="size-4" aria-hidden="true" />
          <span>{t.nurse.tabs.intake}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === "vitals"}
          onClick={() => setActiveTab("vitals")}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold transition-colors cursor-pointer ${
            activeTab === "vitals"
              ? "bg-[#1F8A5B] text-white"
              : "text-[#0F3D2E] hover:bg-[#EAF6EF]"
          }`}
        >
          <Activity className="size-4" aria-hidden="true" />
          <span>{t.nurse.tabs.vitals}</span>
        </button>
      </div>

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : activeTab === "intake" ? (
        <div className="space-y-6">
          {/* Intake Card & Latest Vitals Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>{t.nurse.intakeSection.cardSummaryTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-base text-[#0F3D2E]">
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#EAF6EF] border border-[#B8DEC9] p-4">
                  <div>
                    <p className="text-xs font-semibold text-[#2A5C4A]">
                      {t.healthCard.cardNumberLabel}
                    </p>
                    <p className="font-mono font-bold tabular-nums">
                      {patient.universal_id}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#2A5C4A]">
                      {t.healthCard.bloodGroupLabel}
                    </p>
                    <p className="font-bold">
                      {patient.blood_group || t.healthCard.notSet}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#2A5C4A]">
                      {t.healthCard.dobLabel}
                    </p>
                    <p className="font-semibold tabular-nums">{patient.dob}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#2A5C4A]">
                      {t.healthCard.genderLabel}
                    </p>
                    <p className="font-semibold">
                      {patient.gender || t.healthCard.notSet}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle>{t.nurse.intakeSection.latestVitalsTitle}</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setActiveTab("vitals");
                    setShowVitalsForm(true);
                  }}
                >
                  <Plus aria-hidden="true" />
                  <span>{t.clinicalChart.actions.addVitals}</span>
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {!latestVital ? (
                  <div className="rounded-xl bg-[#EAF6EF] border border-[#B8DEC9] p-4 space-y-3">
                    <p className="text-base text-[#2A5C4A]">
                      {t.nurse.intakeSection.noVitalsYet}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setActiveTab("vitals");
                        setShowVitalsForm(true);
                      }}
                    >
                      <Activity aria-hidden="true" />
                      <span>{t.nurse.intakeSection.recordVitalsNow}</span>
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#EAF6EF] border border-[#B8DEC9] p-4 space-y-1.5">
                    <p className="text-sm font-bold text-[#1F8A5B] tabular-nums">
                      {latestVital.date}
                    </p>
                    <p className="text-lg font-bold text-[#0F3D2E] tabular-nums">
                      {[
                        latestVital.bp_systolic && latestVital.bp_diastolic
                          ? `${t.vitals.bpLabel}: ${latestVital.bp_systolic}/${latestVital.bp_diastolic}`
                          : null,
                        latestVital.pulse !== null
                          ? `${latestVital.pulse} ${t.vitals.pulseUnit}`
                          : null,
                        latestVital.temperature !== null
                          ? `${latestVital.temperature} ${t.vitals.tempUnit}`
                          : null,
                        latestVital.weight_kg !== null
                          ? `${latestVital.weight_kg} ${t.vitals.weightUnit}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Guided Intake Check-In Areas */}
          <Card>
            <CardHeader>
              <CardTitle>{t.nurse.intakeSection.checklistTitle}</CardTitle>
              <p className="text-base text-[#2A5C4A]">
                {t.nurse.intakeSection.checklistSubtitle}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {intakeChecklist.map((label, idx) => (
                  <div
                    key={label}
                    className="flex items-start gap-3 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#1F8A5B] text-sm font-bold text-white tabular-nums">
                      {idx + 1}
                    </span>
                    <p className="text-base font-medium text-[#0F3D2E]">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
              <p className="rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-sm font-medium text-[#2A5C4A]">
                {t.nurse.intakeSection.readinessNote}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* VITALS TAB */
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>{t.nurse.vitalsSection.title}</CardTitle>
                <p className="text-base text-[#2A5C4A]">
                  {t.nurse.vitalsSection.subtitle}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowVitalsForm((prev) => !prev)}
              >
                <Plus aria-hidden="true" />
                <span>{t.clinicalChart.actions.addVitals}</span>
              </Button>
            </CardHeader>
            <CardContent>
              <VitalsRechartsChart
                rows={vitals}
                emptyLabel={t.vitals.chartEmpty}
                bpLabel={t.vitals.bpLabel}
                pulseLabel={t.vitals.pulseLabel}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.nurse.vitalsSection.historyTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {vitals.length === 0 ? (
                <p className="text-base text-[#2A5C4A]">{t.vitals.emptyTitle}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vitals.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1"
                    >
                      <p className="text-sm font-bold text-[#1F8A5B] tabular-nums">
                        {v.date}
                      </p>
                      <p className="text-base font-semibold text-[#0F3D2E] tabular-nums">
                        {[
                          v.bp_systolic && v.bp_diastolic
                            ? `${t.vitals.bpLabel}: ${v.bp_systolic}/${v.bp_diastolic}`
                            : null,
                          v.pulse !== null
                            ? `${v.pulse} ${t.vitals.pulseUnit}`
                            : null,
                          v.temperature !== null
                            ? `${v.temperature} ${t.vitals.tempUnit}`
                            : null,
                          v.weight_kg !== null
                            ? `${v.weight_kg} ${t.vitals.weightUnit}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
