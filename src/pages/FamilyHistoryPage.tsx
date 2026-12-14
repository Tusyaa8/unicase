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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import { familyHistorySchema } from "@/src/lib/file-validation";
import type { FamilyHistoryRow } from "@/src/types/database";
import { cn } from "@/src/lib/utils";

export function FamilyHistoryPage() {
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

  const [entries, setEntries] = useState<FamilyHistoryRow[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  const [selectedChip, setSelectedChip] = useState<string>("Diabetes");
  const [condition, setCondition] = useState<string>("Diabetes");
  const [relation, setRelation] = useState<string>("Mother");
  const [onsetAge, setOnsetAge] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  // Count conditions to show gentle "Hereditary" indicator on repeated conditions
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
    if (chipValue) {
      setCondition(chipValue);
    } else {
      setCondition("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedAge = onsetAge.trim();
    const parsedAge = trimmedAge ? Number(trimmedAge) : null;
    if (
      parsedAge !== null &&
      (Number.isNaN(parsedAge) ||
        !Number.isInteger(parsedAge) ||
        parsedAge < 0 ||
        parsedAge > 120)
    ) {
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
      await fetchEntries();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    await supabase.from("family_history").delete().eq("id", id);
    await fetchEntries();
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.familyHistory.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">
            {t.familyHistory.pageSubtitle}
          </p>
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
          icon={<Users className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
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
            {t.familyHistory.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">
            {t.familyHistory.pageSubtitle}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/app/records">
            <ArrowLeft aria-hidden="true" />
            <span>{t.familyHistory.backToRecords}</span>
          </Link>
        </Button>
      </div>

      {patients.length > 1 && (
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="family-patient-select" className="mb-0">
            {t.healthCard.selectCardLabel}:
          </Label>
          <select
            id="family-patient-select"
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

      <Card>
        <CardHeader>
          <CardTitle>{t.familyHistory.promptHeading}</CardTitle>
          <p className="text-base text-[#2A5C4A]">
            {t.familyHistory.quickChipsLabel}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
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
                      "min-h-[48px] rounded-xl border px-4 py-2.5 text-base font-semibold transition-colors cursor-pointer",
                      active
                        ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                        : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fh-condition">
                  {t.familyHistory.conditionLabel}
                </Label>
                <Input
                  id="fh-condition"
                  type="text"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  placeholder={t.familyHistory.conditionPlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fh-relation">
                  {t.familyHistory.relationLabel}
                </Label>
                <select
                  id="fh-relation"
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                >
                  {relationOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fh-age">
                  {t.familyHistory.onsetAgeLabel}{" "}
                  <span className="font-normal text-[#2A5C4A]">
                    ({t.common.optional})
                  </span>
                </Label>
                <Input
                  id="fh-age"
                  type="number"
                  min={0}
                  max={120}
                  value={onsetAge}
                  onChange={(e) => setOnsetAge(e.target.value)}
                  placeholder={t.familyHistory.onsetAgePlaceholder}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="fh-notes">
                  {t.familyHistory.notesLabel}{" "}
                  <span className="font-normal text-[#2A5C4A]">
                    ({t.common.optional})
                  </span>
                </Label>
                <Input
                  id="fh-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.familyHistory.notesPlaceholder}
                />
              </div>
            </div>

            <Button type="submit" size="lg" disabled={saving}>
              <Plus aria-hidden="true" />
              <span>
                {saving
                  ? t.familyHistory.savingButton
                  : t.familyHistory.addButton}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {loadingEntries ? (
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<Users className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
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
                <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-xl font-bold text-[#0F3D2E]">
                        {entry.condition}
                      </h2>
                      {isHereditary && (
                        <span className="rounded-lg bg-[#CFEBDD] px-2.5 py-1 text-sm font-semibold text-[#0F3D2E]">
                          {t.familyHistory.hereditaryLabel} ·{" "}
                          {t.familyHistory.hereditaryHint}
                        </span>
                      )}
                    </div>
                    <p className="text-base text-[#2A5C4A]">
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
                      <p className="text-base text-[#0F3D2E]">{entry.notes}</p>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleDelete(entry.id)}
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
