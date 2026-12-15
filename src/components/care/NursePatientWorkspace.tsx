import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  ClipboardCheck,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { useToast } from "@/src/components/ui/toast";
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
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<NurseTab>("intake");
  const [showVitalsForm, setShowVitalsForm] = useState(false);

  const [allergies, setAllergies] = useState<AllergyRow[]>([]);
  const [allergyFiles, setAllergyFiles] = useState<MedicalFileRow[]>([]);
  const [vitals, setVitals] = useState<VitalRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [actionError, setActionError] = useState<string | null>(null);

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
      showToast(t.clinicalChart.vitalsForm.savedSuccess, "success");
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
    <div className="space-y-6 min-w-0">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0">
        <BigButton type="button" variant="outline" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          <span>{t.nurse.backToDesk}</span>
        </BigButton>

        <div className="inline-flex items-center gap-2 rounded-xl border border-[#17724B] bg-[#D5EDE0] px-4 py-2 text-[0.9rem] font-bold text-[#0B2E22] min-w-0">
          <ShieldCheck className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />
          <span className="break-words">{t.nurse.workspaceBadge}</span>
        </div>
      </div>

      {/* Explicit Scope & No-Prescribing Guardrail Banner */}
      <div className="rounded-2xl border-2 border-[#17724B] bg-[#D5EDE0] px-5 py-4 space-y-2 text-[#0B2E22] min-w-0">
        <p className="text-[1rem] font-bold break-words">
          {nurseName ? `${nurseName}${hospitalName ? ` · ${hospitalName}` : ""} — ` : ""}
          {t.nurse.limitedScopeNote}
        </p>
        <p className="flex items-start gap-2 text-[0.95rem] font-bold text-[#B5301B]">
          <Ban className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="min-w-0 break-words">{t.nurse.noPrescribeRule}</span>
        </p>
      </div>

      {/* Patient Identity + Nurse Action Bar (Vitals only) */}
      <InfoCard contentClassName="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-[0.9rem] font-bold uppercase tracking-wide text-[#17724B] tabular-nums break-all">
              {t.healthCard.cardNumberLabel}: {patient.universal_id}
            </p>
            <h1 className="text-[1.5rem] sm:text-[1.75rem] font-bold text-[#0B2E22] break-words">
              {patient.full_name}
            </h1>
            <p className="text-[1rem] text-[#1B4838] tabular-nums break-words">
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

          <div className="shrink-0 w-full sm:w-auto">
            <BigButton
              type="button"
              variant={showVitalsForm ? "outline" : "default"}
              onClick={() => {
                setActiveTab("vitals");
                setShowVitalsForm((prev) => !prev);
              }}
            >
              <Activity aria-hidden="true" />
              <span>{t.clinicalChart.actions.addVitals}</span>
            </BigButton>
          </div>
        </div>

        {/* Coral Safety Strip: Allergies & Blood Group ONLY */}
        <div
          className="rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 sm:p-5 space-y-4 min-w-0"
          aria-label={t.clinicalChart.coralStripTitle}
        >
          <div className="flex items-center gap-2 text-[#B5301B]">
            <AlertTriangle className="size-6 shrink-0" aria-hidden="true" />
            <h2 className="text-[1.15rem] font-bold break-words">
              {t.nurse.intakeSection.allergyAlertsTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white border-2 border-[#D98A7C] p-4 space-y-1 min-w-0">
              <p className="text-[0.85rem] font-bold uppercase tracking-wide text-[#B5301B]">
                {t.clinicalChart.allergiesSection.title}
              </p>
              {allergies.length === 0 && allergyFiles.length === 0 ? (
                <p className="text-[0.95rem] text-[#0B2E22]">
                  {t.clinicalChart.noAllergiesLabel}
                </p>
              ) : (
                <ul className="space-y-1 text-[0.95rem] font-bold text-[#9B2915]">
                  {allergies.map((a) => (
                    <li key={a.id} className="break-words">
                      {a.allergen}
                      {a.reaction ? ` (${a.reaction})` : ""}
                    </li>
                  ))}
                  {allergyFiles.map((f) => (
                    <li key={f.id} className="break-words">
                      {f.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl bg-white border-2 border-[#D98A7C] p-4 space-y-1 min-w-0">
              <p className="text-[0.85rem] font-bold uppercase tracking-wide text-[#B5301B]">
                {t.healthCard.bloodGroupLabel}
              </p>
              <p className="text-[1.25rem] font-bold text-[#0B2E22]">
                {patient.blood_group || t.healthCard.notSet}
              </p>
            </div>
          </div>
        </div>
      </InfoCard>

      {actionError && (
        <KindError title={t.common.needHelp} description={actionError} />
      )}

      {/* Vitals Recording Drawer (strictly one column) */}
      {showVitalsForm && (
        <InfoCard
          highlighted
          title={t.clinicalChart.vitalsForm.title}
          headerAction={
            <BigButton
              type="button"
              variant="outline"
              onClick={() => setShowVitalsForm(false)}
            >
              <X aria-hidden="true" />
              <span>{t.common.close}</span>
            </BigButton>
          }
        >
          <form onSubmit={handleSaveVitals} className="space-y-4">
            <FormField id="nurse-v-date" label={t.vitals.dateLabel} required>
              <Input
                id="nurse-v-date"
                type="date"
                value={vDate}
                onChange={(e) => setVDate(e.target.value)}
                required
              />
            </FormField>

            <FormField id="nurse-v-sys" label={t.vitals.bpSystolicLabel}>
              <Input
                id="nurse-v-sys"
                type="number"
                value={vBpSys}
                onChange={(e) => setVBpSys(e.target.value)}
                placeholder="120"
              />
            </FormField>

            <FormField id="nurse-v-dia" label={t.vitals.bpDiastolicLabel}>
              <Input
                id="nurse-v-dia"
                type="number"
                value={vBpDia}
                onChange={(e) => setVBpDia(e.target.value)}
                placeholder="80"
              />
            </FormField>

            <FormField id="nurse-v-pulse" label={t.vitals.pulseLabel}>
              <Input
                id="nurse-v-pulse"
                type="number"
                value={vPulse}
                onChange={(e) => setVPulse(e.target.value)}
                placeholder="72"
              />
            </FormField>

            <FormField id="nurse-v-temp" label={t.vitals.temperatureLabel}>
              <Input
                id="nurse-v-temp"
                type="number"
                step="0.1"
                value={vTemp}
                onChange={(e) => setVTemp(e.target.value)}
                placeholder="36.8"
              />
            </FormField>

            <FormField id="nurse-v-weight" label={t.vitals.weightLabel}>
              <Input
                id="nurse-v-weight"
                type="number"
                step="0.1"
                value={vWeight}
                onChange={(e) => setVWeight(e.target.value)}
                placeholder="64"
              />
            </FormField>

            <BigButton type="submit" disabled={savingVitals}>
              <Activity aria-hidden="true" />
              <span>{t.vitals.saveButton}</span>
            </BigButton>
          </form>
        </InfoCard>
      )}

      {/* Strictly Two Nurse Tabs: Guided Intake & Vitals ONLY */}
      <div
        role="tablist"
        aria-label={t.nurse.title}
        className="flex flex-wrap gap-2 rounded-2xl border-2 border-[#75B090] bg-white p-2 min-w-0"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === "intake"}
          onClick={() => setActiveTab("intake")}
          className={`inline-flex min-h-[56px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[1rem] font-bold transition-colors cursor-pointer ${
            activeTab === "intake"
              ? "bg-[#17724B] text-white"
              : "text-[#0B2E22] hover:bg-[#EAF6EF]"
          }`}
        >
          <ClipboardCheck className="size-5 shrink-0" aria-hidden="true" />
          <span className="break-words">{t.nurse.tabs.intake}</span>
        </button>

        <button
          role="tab"
          type="button"
          aria-selected={activeTab === "vitals"}
          onClick={() => setActiveTab("vitals")}
          className={`inline-flex min-h-[56px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[1rem] font-bold transition-colors cursor-pointer ${
            activeTab === "vitals"
              ? "bg-[#17724B] text-white"
              : "text-[#0B2E22] hover:bg-[#EAF6EF]"
          }`}
        >
          <Activity className="size-5 shrink-0" aria-hidden="true" />
          <span className="break-words">{t.nurse.tabs.vitals}</span>
        </button>
      </div>

      {loading ? (
        <InfoCard>
          <p className="py-4 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </p>
        </InfoCard>
      ) : activeTab === "intake" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InfoCard title={t.nurse.intakeSection.cardSummaryTitle}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#EAF6EF] border-2 border-[#75B090] p-4 text-[#0B2E22]">
                <div className="min-w-0">
                  <p className="text-[0.85rem] font-semibold text-[#1B4838]">
                    {t.healthCard.cardNumberLabel}
                  </p>
                  <p className="font-mono font-bold tabular-nums break-all">
                    {patient.universal_id}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[0.85rem] font-semibold text-[#1B4838]">
                    {t.healthCard.bloodGroupLabel}
                  </p>
                  <p className="font-bold">
                    {patient.blood_group || t.healthCard.notSet}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[0.85rem] font-semibold text-[#1B4838]">
                    {t.healthCard.dobLabel}
                  </p>
                  <p className="font-semibold tabular-nums">{patient.dob}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-[0.85rem] font-semibold text-[#1B4838]">
                    {t.healthCard.genderLabel}
                  </p>
                  <p className="font-semibold break-words">
                    {patient.gender || t.healthCard.notSet}
                  </p>
                </div>
              </div>
            </InfoCard>

            <InfoCard
              title={t.nurse.intakeSection.latestVitalsTitle}
              headerAction={
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setActiveTab("vitals");
                    setShowVitalsForm(true);
                  }}
                >
                  <Plus aria-hidden="true" />
                  <span>{t.clinicalChart.actions.addVitals}</span>
                </BigButton>
              }
            >
              {!latestVital ? (
                <div className="rounded-xl bg-[#EAF6EF] border-2 border-[#75B090] p-4 space-y-3">
                  <p className="text-[1rem] text-[#1B4838]">
                    {t.nurse.intakeSection.noVitalsYet}
                  </p>
                  <BigButton
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setActiveTab("vitals");
                      setShowVitalsForm(true);
                    }}
                  >
                    <Activity aria-hidden="true" />
                    <span>{t.nurse.intakeSection.recordVitalsNow}</span>
                  </BigButton>
                </div>
              ) : (
                <div className="rounded-xl bg-[#EAF6EF] border-2 border-[#75B090] p-4 space-y-1.5 min-w-0">
                  <p className="text-[0.9rem] font-bold text-[#17724B] tabular-nums">
                    {latestVital.date}
                  </p>
                  <p className="text-[1.1rem] font-bold text-[#0B2E22] tabular-nums break-words">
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
            </InfoCard>
          </div>

          <InfoCard
            title={t.nurse.intakeSection.checklistTitle}
            description={t.nurse.intakeSection.checklistSubtitle}
            contentClassName="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {intakeChecklist.map((label, idx) => (
                <div
                  key={label}
                  className="flex items-start gap-3 rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 min-w-0"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#17724B] text-[0.9rem] font-bold text-white tabular-nums">
                    {idx + 1}
                  </span>
                  <p className="text-[1rem] font-semibold text-[#0B2E22] break-words min-w-0">
                    {label}
                  </p>
                </div>
              ))}
            </div>
            <p className="rounded-xl border-2 border-[#75B090] bg-white px-4 py-3 text-[0.95rem] font-semibold text-[#1B4838] break-words">
              {t.nurse.intakeSection.readinessNote}
            </p>
          </InfoCard>
        </div>
      ) : (
        <div className="space-y-6">
          <InfoCard
            title={t.nurse.vitalsSection.title}
            description={t.nurse.vitalsSection.subtitle}
            headerAction={
              <BigButton
                type="button"
                variant="outline"
                onClick={() => setShowVitalsForm((prev) => !prev)}
              >
                <Plus aria-hidden="true" />
                <span>{t.clinicalChart.actions.addVitals}</span>
              </BigButton>
            }
          >
            <VitalsRechartsChart
              rows={vitals}
              emptyLabel={t.vitals.chartEmpty}
              bpLabel={t.vitals.bpLabel}
              pulseLabel={t.vitals.pulseLabel}
            />
          </InfoCard>

          <InfoCard title={t.nurse.vitalsSection.historyTitle}>
            {vitals.length === 0 ? (
              <p className="text-[1rem] text-[#1B4838]">{t.vitals.emptyTitle}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {vitals.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-1 min-w-0"
                  >
                    <p className="text-[0.9rem] font-bold text-[#17724B] tabular-nums">
                      {v.date}
                    </p>
                    <p className="text-[1rem] font-semibold text-[#0B2E22] tabular-nums break-words">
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
          </InfoCard>
        </div>
      )}
    </div>
  );
}
