import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Activity,
  CreditCard,
  FilePlus2,
  FileText,
  HelpCircle,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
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
import { HealthCard } from "@/src/components/health-card/HealthCard";
import { ShareWithDoctorView } from "@/src/components/share/ShareWithDoctorView";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { PatientRow } from "@/src/types/database";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function PatientAppPage() {
  const { t } = useTranslation();
  const { isConfigured, user, loading: authLoading, signOut } = useAuth();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const tab = pathname === "/app/share" ? "share" : searchParams.get("tab") || "home";

  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Edit mode state (never allows editing universal_id)
  const [editing, setEditing] = useState(false);
  const [editBloodGroup, setEditBloodGroup] = useState("");
  const [editHeight, setEditHeight] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const fetchPatients = useCallback(async () => {
    if (!supabase || !user) return;
    setLoadingPatients(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from("patients")
        .select("*, hospitals:primary_hospital_id(name, city)")
        .eq("is_active", true)
        .order("created_at", { ascending: true });

      if (error) {
        setLoadError(t.register.errors.genericCreateCard);
        return;
      }

      const rawList = (data as PatientRow[]) ?? [];
      const doctorIds = Array.from(
        new Set(
          rawList
            .map((p) => p.primary_doctor_id)
            .filter((id): id is string => Boolean(id))
        )
      );

      let doctorMap = new Map<
        string,
        { display_name: string; specialty: string }
      >();

      if (doctorIds.length > 0) {
        const { data: docRows } = await supabase
          .from("verified_doctors_view")
          .select("doctor_id, display_name, specialty")
          .in("doctor_id", doctorIds);

        if (docRows) {
          for (const row of docRows) {
            doctorMap.set(row.doctor_id, {
              display_name: row.display_name,
              specialty: row.specialty,
            });
          }
        }
      }

      const list = rawList.map((p) => ({
        ...p,
        doctors: p.primary_doctor_id
          ? (doctorMap.get(p.primary_doctor_id) ?? null)
          : null,
      }));

      setPatients(list);
      if (list.length > 0) {
        setSelectedPatientId((prev) =>
          list.some((p) => p.id === prev) ? prev : list[0].id
        );
      }
    } finally {
      setLoadingPatients(false);
    }
  }, [user, t.register.errors.genericCreateCard]);

  useEffect(() => {
    if (isConfigured && user) {
      void fetchPatients();
    }
  }, [isConfigured, user, fetchPatients]);

  const activePatient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0] ?? null;

  const startEditing = () => {
    if (!activePatient) return;
    setEditBloodGroup(activePatient.blood_group ?? "");
    setEditHeight(
      activePatient.height_cm !== null ? String(activePatient.height_cm) : ""
    );
    setEditWeight(
      activePatient.weight_kg !== null ? String(activePatient.weight_kg) : ""
    );
    setEditAddress(activePatient.address ?? "");
    setSaveFeedback(null);
    setEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !activePatient) return;

    const h = editHeight.trim() ? Number(editHeight) : null;
    const w = editWeight.trim() ? Number(editWeight) : null;
    if (
      (h !== null && (Number.isNaN(h) || h < 30 || h > 250)) ||
      (w !== null && (Number.isNaN(w) || w < 1 || w > 300))
    ) {
      setLoadError(t.register.errors.invalidMeasurements);
      return;
    }

    setSavingEdit(true);
    setLoadError(null);
    try {
      const { error } = await supabase
        .from("patients")
        .update({
          blood_group: editBloodGroup || null,
          height_cm: h,
          weight_kg: w,
          address: editAddress.trim() || null,
        })
        .eq("id", activePatient.id);

      if (error) {
        setLoadError(t.register.errors.genericCreateCard);
        return;
      }

      setEditing(false);
      setSaveFeedback(t.healthCard.editSuccess);
      await fetchPatients();
    } finally {
      setSavingEdit(false);
    }
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.healthCard.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.healthCard.pageSubtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loadingPatients) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
        <Card>
          <CardContent className="p-8 text-center text-lg font-medium text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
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

  // Secondary mobile nav tabs (Records / Share / Help)
  if (tab === "records") {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">
          {t.healthCard.recordsTabTitle}
        </h1>
        <EmptyState
          icon={<FileText className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.healthCard.recordsTabTitle}
          description={t.healthCard.recordsTabBody}
          action={
            <Button asChild size="lg">
              <Link to="/app/records">
                <FileText aria-hidden="true" />
                <span>{t.records.pageTitle}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="secondary">
              <Link to="/app/upload">
                <FilePlus2 aria-hidden="true" />
                <span>{t.records.addReportButton}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (tab === "share") {
    return (
      <ShareWithDoctorView
        patients={patients}
        activePatient={activePatient}
        selectedPatientId={selectedPatientId}
        onSelectPatientId={setSelectedPatientId}
      />
    );
  }

  if (tab === "help") {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.healthCard.helpTabTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.healthCard.helpTabBody}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-[#CFEBDD]">
                <HelpCircle className="size-6 text-[#1F8A5B]" aria-hidden="true" />
              </div>
              <CardTitle>{t.healthCard.helpHowCardWorksTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base text-[#2A5C4A] leading-relaxed">
                {t.healthCard.helpHowCardWorksBody}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-[#CFEBDD]">
                <ShieldCheck className="size-6 text-[#1F8A5B]" aria-hidden="true" />
              </div>
              <CardTitle>{t.healthCard.helpConsentTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base text-[#2A5C4A] leading-relaxed">
                {t.healthCard.helpConsentBody}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <Button asChild size="lg">
            <Link to="/app">
              <CreditCard aria-hidden="true" />
              <span>{t.healthCard.goToMyCard}</span>
            </Link>
          </Button>
          <Button type="button" size="lg" variant="outline" onClick={signOut}>
            <LogOut aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.healthCard.pageTitle}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.healthCard.pageSubtitle}</p>
        </div>

        {patients.length > 0 && (
          <Button asChild variant="secondary">
            <Link to="/register?add=1">
              <Plus aria-hidden="true" />
              <span>{t.healthCard.addAnotherCard}</span>
            </Link>
          </Button>
        )}
      </div>

      {loadError && (
        <KindError title={t.common.needHelp} description={loadError} />
      )}

      {saveFeedback && (
        <div
          role="status"
          className="rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-4 py-3 text-base font-semibold text-[#0F3D2E]"
        >
          {saveFeedback}
        </div>
      )}

      {patients.length > 1 && (
        <div className="no-print flex flex-wrap items-center gap-3">
          <Label htmlFor="select-patient-card" className="mb-0">
            {t.healthCard.selectCardLabel}:
          </Label>
          <select
            id="select-patient-card"
            value={activePatient?.id ?? ""}
            onChange={(e) => {
              setSelectedPatientId(e.target.value);
              setEditing(false);
            }}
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

      {!activePatient ? (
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
      ) : editing ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.healthCard.editTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveEdit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="edit-blood-group">
                  {t.register.bloodGroupLabel}
                </Label>
                <select
                  id="edit-blood-group"
                  value={editBloodGroup}
                  onChange={(e) => setEditBloodGroup(e.target.value)}
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                >
                  <option value="">{t.register.bloodGroupUnsure}</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-height">{t.register.heightLabel}</Label>
                  <Input
                    id="edit-height"
                    type="number"
                    min={30}
                    max={250}
                    step="0.1"
                    value={editHeight}
                    onChange={(e) => setEditHeight(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-weight">{t.register.weightLabel}</Label>
                  <Input
                    id="edit-weight"
                    type="number"
                    min={1}
                    max={300}
                    step="0.1"
                    value={editWeight}
                    onChange={(e) => setEditWeight(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-address">{t.register.addressLabel}</Label>
                <Input
                  id="edit-address"
                  type="text"
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Button type="submit" size="lg" disabled={savingEdit}>
                  <span>{t.common.save}</span>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => setEditing(false)}
                >
                  <span>{t.common.cancel}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          <HealthCard patient={activePatient} onEditDetails={startEditing} />

          <Card className="no-print">
            <CardHeader>
              <CardTitle>{t.records.pageTitle}</CardTitle>
              <p className="text-base text-[#2A5C4A]">
                {t.healthCard.recordsTabBody}
              </p>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3.5">
              <Button asChild size="lg">
                <Link to="/app/upload">
                  <FilePlus2 aria-hidden="true" />
                  <span>{t.records.addReportButton}</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link to="/app/records">
                  <FileText aria-hidden="true" />
                  <span>{t.records.pageTitle}</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/app/family-history">
                  <Users aria-hidden="true" />
                  <span>{t.records.familyHistoryButton}</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/app/vitals">
                  <Activity aria-hidden="true" />
                  <span>{t.records.vitalsButton}</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/app/audit">
                  <ShieldCheck aria-hidden="true" />
                  <span>{t.audit.viewAuditLink}</span>
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
