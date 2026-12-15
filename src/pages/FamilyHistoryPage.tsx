import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  LogIn,
  Plus,
  Trash2,
  UserPlus,
  Users,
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
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import { familyHistorySchema } from "@/src/lib/file-validation";
import type { FamilyHistoryRow } from "@/src/types/database";
import { cn } from "@/src/lib/utils";

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

export function FamilyHistoryPage() {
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

  const [entries, setEntries] = useState<FamilyHistoryRow[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  const [selectedChip, setSelectedChip] = useState<string>("Diabetes");
  const [condition, setCondition] = useState<string>("Diabetes");
  const [relation, setRelation] = useState<string>("Mother");
  const [onsetAge, setOnsetAge] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState<FamilyHistoryRow | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conditionError, setConditionError] = useState<string | null>(null);
  const [ageError, setAgeError] = useState<string | null>(null);

  const conditionChips = [
    { key: "diabetes", value: "Diabetes", label: t.familyHistory.chips.diabetes },
    {
      key: "heartDisease",
      value: "Heart disease",
      label: t.familyHistory.chips.heartDisease,
    },
    {
      key: "bloodPressure",
      value: "Blood pressure",
      label: t.familyHistory.chips.bloodPressure,
    },
    { key: "cancer", value: "Cancer", label: t.familyHistory.chips.cancer },
    { key: "asthma", value: "Asthma", label: t.familyHistory.chips.asthma },
    { key: "other", value: "", label: t.familyHistory.chips.other },
  ];

  const relationOptions = [
    { value: "Mother", label: t.familyHistory.relations.mother },
    { value: "Father", label: t.familyHistory.relations.father },
    { value: "Sister", label: t.familyHistory.relations.sister },
    { value: "Brother", label: t.familyHistory.relations.brother },
    { value: "Grandmother", label: t.familyHistory.relations.grandmother },
    { value: "Grandfather", label: t.familyHistory.relations.grandfather },
    { value: "Aunt / Uncle", label: t.familyHistory.relations.auntUncle },
    { value: "Other", label: t.familyHistory.relations.other },
  ];

  const fetchEntries = useCallback(async () => {
    if (!supabase || !user || !activePatient) return;
    setLoadingEntries(true);
    try {
      const { data } = await supabase
        .from("family_history")
        .select("*")
        .eq("patient_id", activePatient.id)
        .order("created_at", { ascending: false });
      setEntries((data as FamilyHistoryRow[]) ?? []);
    } finally {
      setLoadingEntries(false);
    }
  }, [user, activePatient]);

  useEffect(() => {
    if (isConfigured && user && activePatient) {
      void fetchEntries();
    } else {
      setEntries([]);
    }
  }, [isConfigured, user, activePatient, fetchEntries]);

  const conditionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of entries) {
      const normalized = item.condition.trim().toLowerCase();
      counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
    }
    return counts;
  }, [entries]);

  const handleChipClick = (chipKey: string, chipValue: string) => {
    setSelectedChip(chipKey);
    setConditionError(null);
    if (chipValue) {
      setCondition(chipValue);
    } else {
      setCondition("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setConditionError(null);
    setAgeError(null);

    const trimmedAge = onsetAge.trim();
    const parsedAge = trimmedAge ? Number(trimmedAge) : null;
    if (
      parsedAge !== null &&
      (Number.isNaN(parsedAge) ||
        !Number.isInteger(parsedAge) ||
        parsedAge < 0 ||
        parsedAge > 120)
    ) {
      setAgeError(t.familyHistory.errorInvalidAge);
      setErrorMessage(t.familyHistory.errorInvalidAge);
      return;
    }

    const parsed = familyHistorySchema.safeParse({
      relation,
      condition,
      onsetAge: parsedAge,
      notes: notes.trim() || null,
    });

    if (!parsed.success) {
      setConditionError(t.familyHistory.errorRequired);
      setErrorMessage(t.familyHistory.errorRequired);
      return;
    }

    if (!supabase || !user || !activePatient) return;

    setSaving(true);
    try {
      const { data: inserted, error } = await supabase
        .from("family_history")
        .insert({
          patient_id: activePatient.id,
          relation: parsed.data.relation,
          condition: parsed.data.condition,
          onset_age: parsed.data.onsetAge,
          notes: parsed.data.notes,
          created_by: user.id,
        })
        .select("id")
        .single();

      if (error || !inserted) {
        setErrorMessage(t.familyHistory.errorSave);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: activePatient.id,
        action: "family_history_added",
        details: { family_history_id: inserted.id },
      });

      setOnsetAge("");
      setNotes("");
      showToast(t.familyHistory.addButton, "success");
      await fetchEntries();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!supabase || !confirmDeleteEntry) return;
    setDeleting(true);
    try {
      await supabase.from("family_history").delete().eq("id", confirmDeleteEntry.id);
      setConfirmDeleteEntry(null);
      showToast(t.common.remove, "info");
      await fetchEntries();
    } finally {
      setDeleting(false);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.familyHistory.pageTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.familyHistory.pageSubtitle}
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
          icon={<Users className="size-8 text-[#17724B]" aria-hidden="true" />}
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
            {t.familyHistory.pageTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.familyHistory.pageSubtitle}
          </p>
        </div>
        <BigButton asChild variant="outline">
          <Link to="/app/records">
            <ArrowLeft aria-hidden="true" />
            <span>{t.familyHistory.backToRecords}</span>
          </Link>
        </BigButton>
      </div>

      {patients.length > 1 && (
        <FormField id="family-patient-select" label={t.healthCard.selectCardLabel}>
          <select
            id="family-patient-select"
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

      <InfoCard
        title={t.familyHistory.promptHeading}
        description={t.familyHistory.quickChipsLabel}
      >
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="flex flex-wrap gap-2.5">
            {conditionChips.map((chip) => {
              const active = selectedChip === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleChipClick(chip.key, chip.value)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-[56px] rounded-xl border-2 px-4 py-2.5 text-[1rem] font-bold transition-colors cursor-pointer",
                    active
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <FormField
            id="fh-condition"
            label={t.familyHistory.conditionLabel}
            required
            error={conditionError}
          >
            <Input
              id="fh-condition"
              type="text"
              value={condition}
              onChange={(e) => {
                setCondition(e.target.value);
                setConditionError(null);
              }}
              placeholder={t.familyHistory.conditionPlaceholder}
              required
            />
          </FormField>

          <FormField id="fh-relation" label={t.familyHistory.relationLabel}>
            <select
              id="fh-relation"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className={selectClasses}
            >
              {relationOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="fh-age"
            label={t.familyHistory.onsetAgeLabel}
            optionalText={t.common.optional}
            error={ageError}
          >
            <Input
              id="fh-age"
              type="number"
              min={0}
              max={120}
              value={onsetAge}
              onChange={(e) => {
                setOnsetAge(e.target.value);
                setAgeError(null);
              }}
              placeholder={t.familyHistory.onsetAgePlaceholder}
            />
          </FormField>

          <FormField
            id="fh-notes"
            label={t.familyHistory.notesLabel}
            optionalText={t.common.optional}
          >
            <Input
              id="fh-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.familyHistory.notesPlaceholder}
            />
          </FormField>

          <BigButton type="submit" disabled={saving}>
            <Plus aria-hidden="true" />
            <span>
              {saving
                ? t.familyHistory.savingButton
                : t.familyHistory.addButton}
            </span>
          </BigButton>
        </form>
      </InfoCard>

      {loadingEntries ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Users className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.familyHistory.emptyTitle}
          description={t.familyHistory.emptyBody}
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => {
            const count =
              conditionCounts.get(entry.condition.trim().toLowerCase()) ?? 1;
            const isHereditary = count >= 2;
            return (
              <Card key={entry.id}>
                <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                        {entry.condition}
                      </h2>
                      {isHereditary && (
                        <span className="rounded-lg bg-[#D5EDE0] px-2.5 py-1 text-[0.9rem] font-bold text-[#0B2E22]">
                          {t.familyHistory.hereditaryLabel} ·{" "}
                          {t.familyHistory.hereditaryHint}
                        </span>
                      )}
                    </div>
                    <p className="text-[1rem] text-[#1B4838] break-words">
                      {[
                        entry.relation,
                        entry.onset_age !== null
                          ? t.familyHistory.ageYears.replace(
                              "{age}",
                              String(entry.onset_age)
                            )
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {entry.notes && (
                      <p className="text-[1rem] text-[#0B2E22] break-words">
                        {entry.notes}
                      </p>
                    )}
                  </div>

                  <BigButton
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmDeleteEntry(entry)}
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
        open={Boolean(confirmDeleteEntry)}
        description={t.confirmDialog.removeRowBody}
        confirmLabel={t.common.remove}
        cancelLabel={t.common.cancel}
        busy={deleting}
        onConfirm={() => void handleDeleteConfirmed()}
        onCancel={() => setConfirmDeleteEntry(null)}
      />
    </PageContainer>
  );
}
