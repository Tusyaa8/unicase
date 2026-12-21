import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  Activity,
  Check,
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
  X,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { HealthCard } from "@/src/components/health-card/HealthCard";
import { ShareWithDoctorView } from "@/src/components/share/ShareWithDoctorView";
import { HospitalDoctorPicker } from "@/src/components/directory/HospitalDoctorPicker";
import {
  PrimaryDoctorConsentCard,
  type PrimaryDoctorConsentState,
} from "@/src/components/share/PrimaryDoctorConsentCard";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated } from "@/src/lib/notifications";
import {
  DEFAULT_SELECTED_CATEGORIES,
  computeExpiryIso,
} from "@/src/lib/sharing";
import { supabase } from "@/src/lib/supabase";
import type {
  GrantScope,
  PatientRow,
  VerifiedDoctorViewRow,
} from "@/src/types/database";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function PatientAppPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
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
  const [editHospitalId, setEditHospitalId] = useState("");
  const [editDoctorId, setEditDoctorId] = useState("");
  const [editDoctorRow, setEditDoctorRow] =
    useState<VerifiedDoctorViewRow | null>(null);
  const [editConsentState, setEditConsentState] =
    useState<PrimaryDoctorConsentState>({
      decision: "no",
      mode: "all",
      categories: DEFAULT_SELECTED_CATEGORIES,
      duration: "7d",
      password: "",
    });
  const [editConsentPasswordError, setEditConsentPasswordError] = useState<
    string | null
  >(null);
  const [editConsentCategoryError, setEditConsentCategoryError] = useState<
    string | null
  >(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ height?: string; weight?: string }>({});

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

      const doctorMap = new Map<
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
    setEditHospitalId(activePatient.primary_hospital_id ?? "");
    setEditDoctorId(activePatient.primary_doctor_id ?? "");
    setEditDoctorRow(null);
    setEditConsentState({
      decision: "no",
      mode: "all",
      categories: DEFAULT_SELECTED_CATEGORIES,
      duration: "7d",
      password: "",
    });
    setEditConsentPasswordError(null);
    setEditConsentCategoryError(null);
    setFieldErrors({});
    setEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !activePatient) return;

    const nextErrs: { height?: string; weight?: string } = {};
    const h = editHeight.trim() ? Number(editHeight) : null;
    const w = editWeight.trim() ? Number(editWeight) : null;
    if (h !== null && (Number.isNaN(h) || h < 30 || h > 250)) {
      nextErrs.height = t.register.errors.invalidMeasurements;
    }
    if (w !== null && (Number.isNaN(w) || w < 1 || w > 300)) {
      nextErrs.weight = t.register.errors.invalidMeasurements;
    }
    if (nextErrs.height || nextErrs.weight) {
      setFieldErrors(nextErrs);
      setLoadError(t.register.errors.invalidMeasurements);
      return;
    }
    setFieldErrors({});
    setEditConsentPasswordError(null);
    setEditConsentCategoryError(null);

    const newDoctorId = editDoctorId || null;
    const newHospitalId = editHospitalId || null;
    const doctorChanged = newDoctorId !== activePatient.primary_doctor_id;
    const liveConsentYes =
      doctorChanged &&
      Boolean(newDoctorId) &&
      Boolean(editDoctorRow?.doctor_user_id) &&
      editConsentState.decision === "yes";

    if (liveConsentYes) {
      if (
        editConsentState.mode === "categories" &&
        editConsentState.categories.length === 0
      ) {
        setEditConsentCategoryError(t.share.primaryDoctorPickCategoryError);
        setLoadError(t.share.primaryDoctorPickCategoryError);
        return;
      }
      if (!editConsentState.password || !user.email) {
        setEditConsentPasswordError(t.share.passwordWrong);
        setLoadError(t.share.passwordWrong);
        return;
      }
    }

    setSavingEdit(true);
    setLoadError(null);
    try {
      if (liveConsentYes && user.email) {
        const { error: pwErr } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: editConsentState.password,
        });
        if (pwErr) {
          await supabase.from("audit_logs").insert({
            user_id: user.id,
            patient_id: activePatient.id,
            action: "consent_password_failed",
            details: { via: "profile_primary_doctor" },
          });
          setEditConsentPasswordError(t.share.passwordWrong);
          setLoadError(t.share.passwordWrong);
          return;
        }
      }

      const { error } = await supabase
        .from("patients")
        .update({
          blood_group: editBloodGroup || null,
          height_cm: h,
          weight_kg: w,
          address: editAddress.trim() || null,
          primary_hospital_id: newHospitalId,
          primary_doctor_id: newDoctorId,
        })
        .eq("id", activePatient.id);

      if (error) {
        setLoadError(t.register.errors.genericCreateCard);
        return;
      }

      if (doctorChanged && newDoctorId) {
        if (liveConsentYes && editDoctorRow?.doctor_user_id) {
          const scope: GrantScope =
            editConsentState.mode === "all"
              ? { mode: "all", categories: [], nurse_limited: false }
              : {
                  mode: "categories",
                  categories: editConsentState.categories,
                  nurse_limited: false,
                };
          const expiresAt = computeExpiryIso(editConsentState.duration);

          const { error: grantErr } = await supabase
            .from("access_grants")
            .insert({
              patient_id: activePatient.id,
              grantee_user_id: editDoctorRow.doctor_user_id,
              grantee_role: "doctor",
              hospital_id: newHospitalId,
              grantee_name: editDoctorRow.display_name,
              hospital_name: editDoctorRow.hospital_name ?? null,
              scope,
              expires_at: expiresAt,
              status: "active",
              granted_by: user.id,
            });

          if (grantErr) {
            if (import.meta.env.DEV) {
              console.error("[PatientAppPage] access_grants insert", grantErr);
            }
            showToast(t.share.primaryDoctorGrantFailedAfterCard, "info");
          } else {
            await supabase.from("audit_logs").insert({
              user_id: user.id,
              patient_id: activePatient.id,
              action: "access_grant_proactive",
              details: {
                grantee_user_id: editDoctorRow.doctor_user_id,
                scope,
                expires_at: expiresAt,
                via: "profile_primary_doctor",
              },
            });
            showToast(t.share.sharingSaved, "success");
          }
        } else {
          const { error: reqErr } = await supabase.rpc(
            "create_primary_doctor_access_request",
            {
              target_patient_id: activePatient.id,
              target_doctor_id: newDoctorId,
            }
          );
          if (reqErr && import.meta.env.DEV) {
            console.error(
              "[PatientAppPage] create_primary_doctor_access_request",
              reqErr
            );
          }
          emitNotificationsUpdated();
        }
      }

      setEditing(false);
      showToast(t.healthCard.editSuccess, "success");
      await fetchPatients();
    } finally {
      setSavingEdit(false);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <div className="space-y-2">
          <h1 className="font-bold text-[#0B2E22]">{t.healthCard.pageTitle}</h1>
          <p className="text-[1rem] text-[#1B4838]">{t.healthCard.pageSubtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingPatients) {
    return (
      <PageContainer>
        <Card>
          <CardContent className="p-8 text-center text-[1rem] font-semibold text-[#1B4838]">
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
          icon={<CreditCard className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <BigButton asChild variant="default">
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

  if (tab === "records") {
    return (
      <PageContainer>
        <h1 className="font-bold text-[#0B2E22]">
          {t.healthCard.recordsTabTitle}
        </h1>
        <EmptyState
          icon={<FileText className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.healthCard.recordsTabTitle}
          description={t.healthCard.recordsTabBody}
          action={
            <BigButton asChild variant="default">
              <Link to="/app/records">
                <FileText aria-hidden="true" />
                <span>{t.records.pageTitle}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/app/upload">
                <FilePlus2 aria-hidden="true" />
                <span>{t.records.addReportButton}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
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
      <PageContainer>
        <div className="space-y-2">
          <h1 className="font-bold text-[#0B2E22]">
            {t.healthCard.helpTabTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838]">{t.healthCard.helpTabBody}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-w-0">
          <InfoCard
            title={t.healthCard.helpHowCardWorksTitle}
            icon={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0]">
                <HelpCircle className="size-5 text-[#17724B]" aria-hidden="true" />
              </span>
            }
          >
            <p className="text-[1rem] text-[#0B2E22] leading-relaxed">
              {t.healthCard.helpHowCardWorksBody}
            </p>
          </InfoCard>

          <InfoCard
            title={t.healthCard.helpConsentTitle}
            icon={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0]">
                <ShieldCheck className="size-5 text-[#17724B]" aria-hidden="true" />
              </span>
            }
          >
            <p className="text-[1rem] text-[#0B2E22] leading-relaxed">
              {t.healthCard.helpConsentBody}
            </p>
          </InfoCard>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
          <BigButton asChild variant="default">
            <Link to="/app">
              <CreditCard aria-hidden="true" />
              <span>{t.healthCard.goToMyCard}</span>
            </Link>
          </BigButton>
          <BigButton type="button" variant="outline" onClick={signOut}>
            <LogOut aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </BigButton>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 min-w-0">
        <div className="space-y-2 min-w-0">
          <h1 className="font-bold text-[#0B2E22]">{t.healthCard.pageTitle}</h1>
          <p className="text-[1rem] text-[#1B4838]">{t.healthCard.pageSubtitle}</p>
        </div>

        {patients.length > 0 && (
          <BigButton asChild variant="outline">
            <Link to="/register?add=1">
              <Plus aria-hidden="true" />
              <span>{t.healthCard.addAnotherCard}</span>
            </Link>
          </BigButton>
        )}
      </div>

      {loadError && (
        <KindError title={t.common.needHelp} description={loadError} />
      )}

      {patients.length > 1 && (
        <div className="no-print">
          <FormField
            id="select-patient-card"
            label={t.healthCard.selectCardLabel}
          >
            <select
              id="select-patient-card"
              value={activePatient?.id ?? ""}
              onChange={(e) => {
                setSelectedPatientId(e.target.value);
                setEditing(false);
              }}
              className="min-h-[56px] w-full sm:w-auto min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] font-bold text-[#0B2E22]"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.universal_id})
                </option>
              ))}
            </select>
          </FormField>
        </div>
      )}

      {!activePatient ? (
        <EmptyState
          icon={<CreditCard className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.healthCard.noCardTitle}
          description={t.healthCard.noCardBody}
          action={
            <BigButton asChild variant="default">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.healthCard.createCardAction}</span>
              </Link>
            </BigButton>
          }
        />
      ) : editing ? (
        <InfoCard title={t.healthCard.editTitle}>
          <form onSubmit={handleSaveEdit} className="space-y-5">
            <FormField
              id="edit-blood-group"
              label={t.register.bloodGroupLabel}
              optionalText={t.common.optional}
            >
              <select
                id="edit-blood-group"
                value={editBloodGroup}
                onChange={(e) => setEditBloodGroup(e.target.value)}
                className="flex min-h-[56px] w-full rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22]"
              >
                <option value="">{t.register.bloodGroupUnsure}</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="edit-height"
              label={t.register.heightLabel}
              optionalText={t.common.optional}
              error={fieldErrors.height}
            >
              <Input
                id="edit-height"
                type="number"
                min={30}
                max={250}
                step="0.1"
                value={editHeight}
                onChange={(e) => setEditHeight(e.target.value)}
              />
            </FormField>

            <FormField
              id="edit-weight"
              label={t.register.weightLabel}
              optionalText={t.common.optional}
              error={fieldErrors.weight}
            >
              <Input
                id="edit-weight"
                type="number"
                min={1}
                max={300}
                step="0.1"
                value={editWeight}
                onChange={(e) => setEditWeight(e.target.value)}
              />
            </FormField>

            <FormField
              id="edit-address"
              label={t.register.addressLabel}
              optionalText={t.common.optional}
            >
              <Input
                id="edit-address"
                type="text"
                value={editAddress}
                onChange={(e) => setEditAddress(e.target.value)}
              />
            </FormField>

            <div className="space-y-4 border-t-2 border-[#D5EDE0] pt-5 min-w-0">
              <div className="space-y-2 min-w-0">
                <h3 className="text-[1.15rem] font-bold text-[#0B2E22]">
                  {t.healthCard.primaryDoctorSectionTitle}
                </h3>
                <p className="rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] px-4 py-3 text-[0.95rem] text-[#1B4838] leading-relaxed break-words">
                  {t.healthCard.primaryDoctorChangeNote}{" "}
                  <Link
                    to="/app/share"
                    className="font-bold text-[#17724B] underline underline-offset-4"
                  >
                    {t.healthCard.primaryDoctorManageShareLink}
                  </Link>
                </p>
              </div>

              {editDoctorId && (
                <div>
                  <BigButton
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditDoctorId("");
                      setEditDoctorRow(null);
                      setEditConsentState({
                        decision: "no",
                        mode: "all",
                        categories: DEFAULT_SELECTED_CATEGORIES,
                        duration: "7d",
                        password: "",
                      });
                      setEditConsentPasswordError(null);
                      setEditConsentCategoryError(null);
                    }}
                  >
                    <X aria-hidden="true" />
                    <span>{t.healthCard.removeDoctorButton}</span>
                  </BigButton>
                </div>
              )}

              <HospitalDoctorPicker
                idPrefix="edit"
                selectedHospitalId={editHospitalId}
                selectedDoctorId={editDoctorId}
                onSelectHospital={(h) => {
                  setEditHospitalId(h?.id ?? "");
                  setEditDoctorId("");
                  setEditDoctorRow(null);
                  setEditConsentState({
                    decision: "no",
                    mode: "all",
                    categories: DEFAULT_SELECTED_CATEGORIES,
                    duration: "7d",
                    password: "",
                  });
                }}
                onSelectDoctor={(d) => {
                  setEditDoctorRow(d);
                  setEditDoctorId(d?.doctor_id ?? "");
                  setEditConsentState({
                    decision: "no",
                    mode: "all",
                    categories: DEFAULT_SELECTED_CATEGORIES,
                    duration: "7d",
                    password: "",
                  });
                  setEditConsentPasswordError(null);
                  setEditConsentCategoryError(null);
                }}
              />

              {editDoctorId && editDoctorId !== activePatient.primary_doctor_id && (
                <PrimaryDoctorConsentCard
                  idPrefix="edit"
                  doctor={editDoctorRow}
                  value={editConsentState}
                  onChange={(next) => {
                    setEditConsentState(next);
                    setEditConsentPasswordError(null);
                    setEditConsentCategoryError(null);
                  }}
                  passwordError={editConsentPasswordError}
                  categoryError={editConsentCategoryError}
                />
              )}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
              <BigButton type="submit" disabled={savingEdit}>
                <Check aria-hidden="true" />
                <span>{t.common.save}</span>
              </BigButton>
              <BigButton
                type="button"
                variant="outline"
                onClick={() => setEditing(false)}
              >
                <X aria-hidden="true" />
                <span>{t.common.cancel}</span>
              </BigButton>
            </div>
          </form>
        </InfoCard>
      ) : (
        <div className="space-y-8 min-w-0">
          <HealthCard patient={activePatient} onEditDetails={startEditing} />

          <InfoCard
            className="no-print"
            title={t.records.pageTitle}
            description={t.healthCard.recordsTabBody}
          >
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
              <BigButton asChild variant="outline">
                <Link to="/app/upload">
                  <FilePlus2 aria-hidden="true" />
                  <span>{t.records.addReportButton}</span>
                </Link>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/app/records">
                  <FileText aria-hidden="true" />
                  <span>{t.records.pageTitle}</span>
                </Link>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/app/family-history">
                  <Users aria-hidden="true" />
                  <span>{t.records.familyHistoryButton}</span>
                </Link>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/app/vitals">
                  <Activity aria-hidden="true" />
                  <span>{t.records.vitalsButton}</span>
                </Link>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/app/audit">
                  <ShieldCheck aria-hidden="true" />
                  <span>{t.audit.viewAuditLink}</span>
                </Link>
              </BigButton>
            </div>
          </InfoCard>
        </div>
      )}
    </PageContainer>
  );
}
