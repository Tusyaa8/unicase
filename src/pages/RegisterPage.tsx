import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  MailCheck,
  User,
  Users,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { DobSelect } from "@/src/components/ui/dob-select";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { StepProgress } from "@/src/components/ui/step-progress";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { HospitalDoctorPicker } from "@/src/components/directory/HospitalDoctorPicker";
import {
  PrimaryDoctorConsentCard,
  type PrimaryDoctorConsentState,
} from "@/src/components/share/PrimaryDoctorConsentCard";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated } from "@/src/lib/notifications";
import {
  DEFAULT_SELECTED_CATEGORIES,
  computeExpiryIso,
} from "@/src/lib/sharing";
import { supabase } from "@/src/lib/supabase";
import {
  createPatientStep2Schema,
  createSignupSchema,
  mapRegistrationError,
  normalizeIndianMobile,
} from "@/src/lib/phone";
import type { GrantScope, VerifiedDoctorViewRow } from "@/src/types/database";
import { cn } from "@/src/lib/utils";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function RegisterPage() {
  const { t, language } = useTranslation();
  const { showToast } = useToast();
  const {
    isConfigured,
    user,
    profile,
    loading: authLoading,
    profileLoading,
    refreshProfile,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const addingFamilyCard = searchParams.get("add") === "1";

  const [step, setStep] = useState<number>(1);
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState(false);

  // Step 1 fields (Account)
  const [accountRole, setAccountRole] = useState<"patient" | "guardian">(
    "patient"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountName, setAccountName] = useState("");
  const [phone, setPhone] = useState("");

  // Step 2 fields (About the patient)
  const [patientName, setPatientName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [patientPhone, setPatientPhone] = useState("");
  const [birthTime, setBirthTime] = useState("");

  // Step 3 fields (Health Card basics)
  const [bloodGroup, setBloodGroup] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [address, setAddress] = useState("");

  // Step 4 fields (Usual hospital and doctor + explicit consent default NO)
  const [primaryHospitalId, setPrimaryHospitalId] = useState("");
  const [primaryDoctorId, setPrimaryDoctorId] = useState("");
  const [selectedDoctorRow, setSelectedDoctorRow] =
    useState<VerifiedDoctorViewRow | null>(null);
  const [consentState, setConsentState] = useState<PrimaryDoctorConsentState>({
    decision: "no",
    mode: "all",
    categories: DEFAULT_SELECTED_CATEGORIES,
    duration: "7d",
    password: "",
  });
  const [consentPasswordError, setConsentPasswordError] = useState<string | null>(
    null
  );
  const [consentCategoryError, setConsentCategoryError] = useState<string | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!authLoading && !profileLoading && user && profile && step === 1) {
      setStep(2);
      if (!addingFamilyCard && profile.full_name && !patientName) {
        setPatientName(profile.full_name);
      }
      if (!addingFamilyCard && profile.phone && !patientPhone) {
        setPatientPhone(profile.phone);
      }
      if (profile.role === "guardian") {
        setAccountRole("guardian");
      }
    }
  }, [
    authLoading,
    profileLoading,
    user,
    step,
    profile,
    addingFamilyCard,
    patientName,
    patientPhone,
  ]);

  const todayIso = useMemo(() => new Date().toISOString().split("T")[0], []);

  const regErrorMessages = useMemo(
    () => ({
      emailExists: t.register.errors.accountExists,
      phoneExists: t.register.errors.phoneExists,
      invalidPhone: t.register.errors.invalidPhone,
      duplicateAdult: t.register.errors.duplicateAdult,
      duplicateDependent: t.register.errors.duplicateDependent,
      fallback: t.register.errors.genericCreateCard,
    }),
    [t]
  );

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="font-bold text-[#0B2E22]">{t.register.title}</h1>
          <p className="text-[1rem] text-[#1B4838]">{t.register.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorTitle(null);
    setErrorMessage(null);

    const signupSchema = createSignupSchema({
      nameRequired: t.register.errors.nameRequired,
      phoneInvalid: t.register.errors.invalidPhone,
      emailInvalid: t.register.errors.invalidEmail,
      passwordTooShort: t.register.errors.passwordTooShort,
    });

    const parsed = signupSchema.safeParse({
      accountName,
      phone,
      email,
      password,
    });

    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrs[key]) {
          nextErrs[key] = issue.message;
        }
      }
      setFieldErrors(nextErrs);
      setErrorMessage(t.register.errors.fixBeforeContinuing);
      return;
    }

    setFieldErrors({});
    if (!supabase) return;

    const {
      accountName: trimmedName,
      phone: normalizedPhone,
      email: trimmedEmail,
      password: validatedPassword,
    } = parsed.data;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: validatedPassword,
        options: {
          data: {
            role: accountRole,
            full_name: trimmedName,
            phone: normalizedPhone,
            language,
          },
        },
      });

      if (error) {
        setErrorTitle(t.common.needHelp);
        setErrorMessage(
          mapRegistrationError(error, "signup", {
            ...regErrorMessages,
            fallback: t.register.errors.genericSignup,
          })
        );
        return;
      }

      // Supabase returns an obfuscated user with empty identities when email already exists
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorTitle(t.common.needHelp);
        setErrorMessage(t.register.errors.accountExists);
        return;
      }

      if (!data.session) {
        setAwaitingEmailConfirm(true);
        return;
      }

      await refreshProfile();
      if (accountRole === "patient" && !patientName) {
        setPatientName(trimmedName);
      }
      if (!addingFamilyCard && !patientPhone) {
        setPatientPhone(normalizedPhone);
      }
      setPhone(normalizedPhone);
      setStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2Next = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorTitle(null);
    setErrorMessage(null);

    const step2Schema = createPatientStep2Schema({
      nameRequired: t.register.errors.nameRequired,
      dobRequired: t.register.errors.dobRequired,
      dobFuture: t.register.errors.dobFuture,
      phoneInvalid: t.register.errors.invalidPhone,
      todayIso,
    });

    const parsed = step2Schema.safeParse({
      patientName,
      dob,
      isMinor,
      phone: patientPhone,
    });

    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrs[key]) {
          nextErrs[key] = issue.message;
        }
      }
      setFieldErrors(nextErrs);
      setErrorMessage(t.register.errors.fixBeforeContinuing);
      return;
    }

    if (!isMinor) {
      const normalized = normalizeIndianMobile(patientPhone);
      if (normalized) {
        setPatientPhone(normalized);
      }
    }

    setFieldErrors({});
    setStep(3);
  };

  const handleStep3Next = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorTitle(null);
    setErrorMessage(null);
    const nextErrs: Record<string, string> = {};

    if (heightCm.trim()) {
      const h = Number(heightCm);
      if (Number.isNaN(h) || h < 30 || h > 250) {
        nextErrs.heightCm = t.register.errors.invalidMeasurements;
      }
    }
    if (weightKg.trim()) {
      const w = Number(weightKg);
      if (Number.isNaN(w) || w < 1 || w > 300) {
        nextErrs.weightKg = t.register.errors.invalidMeasurements;
      }
    }

    if (Object.keys(nextErrs).length > 0) {
      setFieldErrors(nextErrs);
      setErrorMessage(t.register.errors.invalidMeasurements);
      return;
    }
    setFieldErrors({});
    setStep(4);
  };

  const submitHealthCard = async (skipHospitalAndDoctor = false) => {
    setErrorTitle(null);
    setErrorMessage(null);
    if (!supabase || !user) return;

    const cleanName = patientName.trim();
    const normalizedPatientPhone = isMinor
      ? null
      : normalizeIndianMobile(patientPhone);

    if (!cleanName || !dob || (!isMinor && !normalizedPatientPhone)) {
      setStep(2);
      setFieldErrors({
        ...(cleanName ? {} : { patientName: t.register.errors.nameRequired }),
        ...(dob ? {} : { dob: t.register.errors.dobRequired }),
        ...(!isMinor && !normalizedPatientPhone
          ? { phone: t.register.errors.invalidPhone }
          : {}),
      });
      setErrorTitle(t.register.errors.fixBeforeContinuing);
      setErrorMessage(t.register.errors.fixBeforeContinuing);
      return;
    }

    setConsentPasswordError(null);
    setConsentCategoryError(null);

    const chosenHospitalId = skipHospitalAndDoctor
      ? null
      : primaryHospitalId || null;
    const chosenDoctorId = skipHospitalAndDoctor
      ? null
      : primaryDoctorId || null;
    const chosenDoctorUserId =
      !skipHospitalAndDoctor && selectedDoctorRow?.doctor_user_id
        ? selectedDoctorRow.doctor_user_id
        : null;
    const liveConsentYes =
      Boolean(chosenDoctorId) &&
      Boolean(chosenDoctorUserId) &&
      consentState.decision === "yes";

    if (liveConsentYes) {
      if (
        consentState.mode === "categories" &&
        consentState.categories.length === 0
      ) {
        setConsentCategoryError(t.share.primaryDoctorPickCategoryError);
        setErrorTitle(t.register.errors.fixBeforeContinuing);
        setErrorMessage(t.share.primaryDoctorPickCategoryError);
        return;
      }
      if (!consentState.password) {
        setConsentPasswordError(t.share.passwordWrong);
        setErrorTitle(t.common.needHelp);
        setErrorMessage(t.share.passwordWrong);
        return;
      }
    }

    setSubmitting(true);
    try {
      if (liveConsentYes) {
        if (!user.email) {
          setConsentPasswordError(t.share.passwordWrong);
          setErrorTitle(t.common.needHelp);
          setErrorMessage(t.share.passwordWrong);
          return;
        }
        const { error: pwError } = await supabase.auth.signInWithPassword({
          email: user.email,
          password: consentState.password,
        });
        if (pwError) {
          await supabase.from("audit_logs").insert({
            user_id: user.id,
            action: "consent_password_failed",
            details: { via: "registration_primary_doctor" },
          });
          setConsentPasswordError(t.share.passwordWrong);
          setErrorTitle(t.common.needHelp);
          setErrorMessage(t.share.passwordWrong);
          return;
        }
      }

      const effectiveRole = profile?.role ?? accountRole;
      const parsedHeight = heightCm.trim() ? Number(heightCm) : null;
      const parsedWeight = weightKg.trim() ? Number(weightKg) : null;
      const chosenBirthTime = isMinor && birthTime ? birthTime : null;

      let createdPatientId: string | null = null;

      // Prefer SECURITY DEFINER RPC (self-heals missing profile rows & ensures atomic audit log)
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "create_patient_health_card",
        {
          input_full_name: cleanName,
          input_dob: dob,
          input_gender: gender || null,
          input_blood_group: bloodGroup || null,
          input_height_cm: parsedHeight,
          input_weight_kg: parsedWeight,
          input_address: address.trim() || null,
          input_primary_hospital_id: chosenHospitalId,
          input_primary_doctor_id: chosenDoctorId,
          input_is_minor: isMinor,
          input_account_role: effectiveRole,
          input_phone: normalizedPatientPhone,
          input_birth_time: chosenBirthTime,
        }
      );

      if (!rpcError && rpcData) {
        createdPatientId =
          typeof rpcData === "object" && rpcData !== null && "id" in rpcData
            ? String((rpcData as { id: string }).id)
            : null;
      } else {
        const rpcMsg = (rpcError?.message ?? "").toLowerCase();
        const rpcMissing =
          rpcError?.code === "PGRST202" ||
          rpcError?.code === "42883" ||
          rpcMsg.includes("create_patient_health_card");

        if (rpcError && !rpcMissing) {
          setErrorTitle(t.common.needHelp);
          setErrorMessage(
            mapRegistrationError(rpcError, "create_card", regErrorMessages)
          );
          return;
        }

        // Fallback when migration 000014/000015 is not yet deployed: direct insert into patients
        // Never pass universal_id from client; Postgres BEFORE INSERT trigger generates it.
        const { data: createdPatient, error } = await supabase
          .from("patients")
          .insert({
            owner_user_id: user.id,
            guardian_user_id: effectiveRole === "guardian" ? user.id : null,
            full_name: cleanName,
            dob,
            birth_time: chosenBirthTime,
            gender: gender || null,
            blood_group: bloodGroup || null,
            height_cm: parsedHeight,
            weight_kg: parsedWeight,
            address: address.trim() || null,
            phone: normalizedPatientPhone,
            primary_hospital_id: chosenHospitalId,
            primary_doctor_id: chosenDoctorId,
            is_minor: isMinor,
          })
          .select("id")
          .single();

        if (error || !createdPatient) {
          setErrorTitle(t.common.needHelp);
          setErrorMessage(
            mapRegistrationError(error, "create_card", regErrorMessages)
          );
          return;
        }

        createdPatientId = createdPatient.id;

        await supabase.from("audit_logs").insert({
          user_id: user.id,
          patient_id: createdPatient.id,
          action: "patient_card_created",
          details: { is_minor: isMinor },
        });
      }

      if (createdPatientId && chosenDoctorId) {
        if (liveConsentYes && chosenDoctorUserId) {
          const scope: GrantScope =
            consentState.mode === "all"
              ? { mode: "all", categories: [], nurse_limited: false }
              : {
                  mode: "categories",
                  categories: consentState.categories,
                  nurse_limited: false,
                };
          const expiresAt = computeExpiryIso(consentState.duration);

          const { error: grantErr } = await supabase
            .from("access_grants")
            .insert({
              patient_id: createdPatientId,
              grantee_user_id: chosenDoctorUserId,
              grantee_role: "doctor",
              hospital_id: chosenHospitalId,
              grantee_name: selectedDoctorRow?.display_name ?? null,
              hospital_name: selectedDoctorRow?.hospital_name ?? null,
              scope,
              expires_at: expiresAt,
              status: "active",
              granted_by: user.id,
            });

          if (grantErr) {
            if (import.meta.env.DEV) {
              console.error("[RegisterPage] access_grants insert", grantErr);
            }
            showToast(t.share.primaryDoctorGrantFailedAfterCard, "info");
          } else {
            await supabase.from("audit_logs").insert({
              user_id: user.id,
              patient_id: createdPatientId,
              action: "access_grant_proactive",
              details: {
                grantee_user_id: chosenDoctorUserId,
                scope,
                expires_at: expiresAt,
                via: "registration_primary_doctor",
              },
            });
            showToast(t.share.sharingSaved, "success");
          }
        } else {
          // Default ("No, not now"): create pending request labelled "You chose Dr. X as your doctor"
          const { error: reqErr } = await supabase.rpc(
            "create_primary_doctor_access_request",
            {
              target_patient_id: createdPatientId,
              target_doctor_id: chosenDoctorId,
            }
          );
          if (reqErr && import.meta.env.DEV) {
            console.error("[RegisterPage] create_primary_doctor_access_request", reqErr);
          }
          emitNotificationsUpdated();
        }
      }

      await refreshProfile();
      navigate("/app");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitHealthCard(false);
  };

  if (awaitingEmailConfirm) {
    return (
      <PageContainer maxWidth="narrow">
        <Card className="text-center">
          <CardContent className="flex flex-col items-center py-10 px-6 sm:px-10">
            <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#0B2E22]">
              <MailCheck className="size-8 text-[#17724B]" aria-hidden="true" />
            </div>
            <h1 className="font-bold text-[#0B2E22] mb-3">
              {t.register.confirmEmailTitle}
            </h1>
            <p className="max-w-md text-[1rem] text-[#1B4838] leading-relaxed mb-7">
              {t.register.confirmEmailBody}
            </p>
            <BigButton asChild>
              <Link to="/login">
                <ArrowRight aria-hidden="true" />
                <span>{t.register.goToSignIn}</span>
              </Link>
            </BigButton>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth={step === 4 ? "default" : "narrow"}>
      <div className="space-y-2">
        <h1 className="font-bold text-[#0B2E22]">{t.register.title}</h1>
        <p className="text-[1rem] text-[#1B4838]">{t.register.subtitle}</p>
      </div>

      <InfoCard>
        <StepProgress currentStep={step} totalSteps={4} />
      </InfoCard>

      {errorMessage && (
        <KindError
          title={errorTitle || t.register.errors.fixBeforeContinuing}
          description={errorMessage}
        />
      )}

      {/* Step 1: Account & Role (One-column) */}
      {step === 1 && (
        <InfoCard title={t.register.step1Title} description={t.register.step1Help}>
          <form onSubmit={handleStep1Submit} className="space-y-6" noValidate>
            <div className="space-y-3">
              <Label>{t.register.whoIsThisFor}</Label>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setAccountRole("patient")}
                  aria-pressed={accountRole === "patient"}
                  className={cn(
                    "flex min-h-[64px] w-full items-start gap-3.5 rounded-xl border-2 p-4 text-left transition-colors cursor-pointer",
                    accountRole === "patient"
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  <User
                    className="mt-0.5 size-6 shrink-0 text-[#17724B]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 space-y-1">
                    <span className="block text-[1rem] font-bold">
                      {t.register.rolePatientLabel}
                    </span>
                    <span className="block text-[0.9rem] text-[#1B4838]">
                      {t.register.rolePatientDesc}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAccountRole("guardian")}
                  aria-pressed={accountRole === "guardian"}
                  className={cn(
                    "flex min-h-[64px] w-full items-start gap-3.5 rounded-xl border-2 p-4 text-left transition-colors cursor-pointer",
                    accountRole === "guardian"
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  <Users
                    className="mt-0.5 size-6 shrink-0 text-[#17724B]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 space-y-1">
                    <span className="block text-[1rem] font-bold">
                      {t.register.roleGuardianLabel}
                    </span>
                    <span className="block text-[0.9rem] text-[#1B4838]">
                      {t.register.roleGuardianDesc}
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <FormField
              id="reg-account-name"
              label={t.register.yourNameLabel}
              required
              error={fieldErrors.accountName}
            >
              <Input
                id="reg-account-name"
                type="text"
                autoComplete="name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder={t.register.yourNamePlaceholder}
                required
              />
            </FormField>

            <FormField
              id="reg-phone"
              label={t.register.phoneLabel}
              required
              hint={t.register.phoneHint}
              error={fieldErrors.phone}
            >
              <Input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: "" }));
                  }
                }}
                placeholder={t.register.phonePlaceholder}
                required
              />
            </FormField>

            <FormField
              id="reg-email"
              label={t.register.emailLabel}
              required
              error={fieldErrors.email}
            >
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.register.emailPlaceholder}
                required
              />
            </FormField>

            <FormField
              id="reg-password"
              label={t.register.passwordLabel}
              required
              hint={t.register.passwordHint}
              error={fieldErrors.password}
            >
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.register.passwordPlaceholder}
                minLength={8}
                required
              />
            </FormField>

            <div className="space-y-4 border-t-2 border-[#D5EDE0] pt-5">
              <StepProgress currentStep={step} totalSteps={4} />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <BigButton type="submit" disabled={submitting}>
                  <span>
                    {submitting
                      ? t.register.creatingAccount
                      : t.register.createAccountButton}
                  </span>
                  <ArrowRight aria-hidden="true" />
                </BigButton>

                <BigButton asChild variant="outline">
                  <Link to="/login">
                    <span>{t.register.alreadyHaveAccount}</span>
                  </Link>
                </BigButton>
              </div>
            </div>
          </form>
        </InfoCard>
      )}

      {/* Step 2: About the patient (One-column + DOB 3 selects) */}
      {step === 2 && (
        <InfoCard title={t.register.step2Title} description={t.register.step2Help}>
          <form onSubmit={handleStep2Next} className="space-y-6" noValidate>
            <FormField
              id="reg-patient-name"
              label={t.register.patientNameLabel}
              required
              error={fieldErrors.patientName}
            >
              <Input
                id="reg-patient-name"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={t.register.patientNamePlaceholder}
                required
              />
            </FormField>

            <FormField
              id="reg-dob-day"
              label={t.register.dobLabel}
              required
              error={fieldErrors.dob}
            >
              <DobSelect
                idPrefix="reg-dob"
                value={dob}
                onChange={(iso) => setDob(iso)}
                error={Boolean(fieldErrors.dob)}
              />
            </FormField>

            <div className="space-y-2">
              <Label>{t.register.genderLabel}</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { value: "Female", label: t.register.genderOptions.female },
                  { value: "Male", label: t.register.genderOptions.male },
                  { value: "Other", label: t.register.genderOptions.other },
                  {
                    value: "Prefer not to say",
                    label: t.register.genderOptions.preferNotToSay,
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setGender(opt.value)}
                    aria-pressed={gender === opt.value}
                    className={cn(
                      "flex min-h-[56px] items-center justify-center rounded-xl border-2 px-4 py-3 text-[1rem] font-bold transition-colors cursor-pointer",
                      gender === opt.value
                        ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                        : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex min-h-[56px] items-center gap-3.5 rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] px-4 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isMinor}
                onChange={(e) => {
                  setIsMinor(e.target.checked);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: "" }));
                  }
                }}
                className="size-6 accent-[#17724B] shrink-0"
              />
              <span className="text-[1rem] font-medium text-[#0B2E22]">
                {t.register.isMinorLabel}
              </span>
            </label>

            {!isMinor ? (
              <FormField
                id="reg-patient-phone"
                label={t.register.patientPhoneLabel}
                required
                hint={t.register.patientPhoneHint}
                error={fieldErrors.phone}
              >
                <Input
                  id="reg-patient-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={patientPhone}
                  onChange={(e) => {
                    setPatientPhone(e.target.value);
                    if (fieldErrors.phone) {
                      setFieldErrors((prev) => ({ ...prev, phone: "" }));
                    }
                  }}
                  placeholder={t.register.phonePlaceholder}
                  required
                />
              </FormField>
            ) : (
              <div className="space-y-4">
                <p className="rounded-xl border-2 border-[#B5DAC6] bg-[#F1F8F4] px-4 py-3 text-[0.95rem] leading-relaxed text-[#1B4838]">
                  {t.register.dependentNoPhoneNote}
                </p>
                <FormField
                  id="reg-birth-time"
                  label={t.register.birthTimeLabel}
                  optionalText={t.common.optional}
                  hint={t.register.birthTimeHint}
                >
                  <Input
                    id="reg-birth-time"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                  />
                </FormField>
              </div>
            )}

            <div className="space-y-4 border-t-2 border-[#D5EDE0] pt-5">
              <StepProgress currentStep={step} totalSteps={4} />
              <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                <BigButton type="submit">
                  <span>{t.common.next}</span>
                  <ArrowRight aria-hidden="true" />
                </BigButton>
              </div>
            </div>
          </form>
        </InfoCard>
      )}

      {/* Step 3: Health Card basics (One-column) */}
      {step === 3 && (
        <InfoCard title={t.register.step3Title} description={t.register.step3Help}>
          <form onSubmit={handleStep3Next} className="space-y-6" noValidate>
            <div className="space-y-2">
              <Label>
                {t.register.bloodGroupLabel}{" "}
                <span className="text-[0.85rem] font-normal text-[#1B4838]">
                  ({t.common.optional})
                </span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {BLOOD_GROUPS.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBloodGroup(bloodGroup === bg ? "" : bg)}
                    aria-pressed={bloodGroup === bg}
                    className={cn(
                      "flex min-h-[56px] items-center justify-center rounded-xl border-2 px-3 py-2 text-[1rem] font-bold transition-colors cursor-pointer",
                      bloodGroup === bg
                        ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                        : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                    )}
                  >
                    {bg}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setBloodGroup("")}
                  aria-pressed={bloodGroup === ""}
                  className={cn(
                    "col-span-2 sm:col-span-4 flex min-h-[56px] items-center justify-center rounded-xl border-2 px-4 py-2 text-[1rem] font-bold transition-colors cursor-pointer",
                    bloodGroup === ""
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  {t.register.bloodGroupUnsure}
                </button>
              </div>
            </div>

            <FormField
              id="reg-height"
              label={t.register.heightLabel}
              optionalText={t.common.optional}
              error={fieldErrors.heightCm}
            >
              <Input
                id="reg-height"
                type="number"
                inputMode="decimal"
                min={30}
                max={250}
                step="0.1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder={t.register.heightPlaceholder}
              />
            </FormField>

            <FormField
              id="reg-weight"
              label={t.register.weightLabel}
              optionalText={t.common.optional}
              error={fieldErrors.weightKg}
            >
              <Input
                id="reg-weight"
                type="number"
                inputMode="decimal"
                min={1}
                max={300}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder={t.register.weightPlaceholder}
              />
            </FormField>

            <FormField
              id="reg-address"
              label={t.register.addressLabel}
              optionalText={t.common.optional}
            >
              <Input
                id="reg-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.register.addressPlaceholder}
              />
            </FormField>

            <div className="space-y-4 border-t-2 border-[#D5EDE0] pt-5">
              <StepProgress currentStep={step} totalSteps={4} />
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft aria-hidden="true" />
                  <span>{t.common.back}</span>
                </BigButton>
                <BigButton type="submit">
                  <span>{t.common.next}</span>
                  <ArrowRight aria-hidden="true" />
                </BigButton>
              </div>
            </div>
          </form>
        </InfoCard>
      )}

      {/* Step 4: Usual Hospital & Doctor */}
      {step === 4 && (
        <InfoCard title={t.register.step4Title} description={t.register.step4Help}>
          <form onSubmit={handleCreateCard} className="space-y-6">
            <HospitalDoctorPicker
              idPrefix="reg"
              selectedHospitalId={primaryHospitalId}
              selectedDoctorId={primaryDoctorId}
              onSelectHospital={(h) => {
                setPrimaryHospitalId(h?.id ?? "");
                setSelectedDoctorRow(null);
                setPrimaryDoctorId("");
                setConsentState({
                  decision: "no",
                  mode: "all",
                  categories: DEFAULT_SELECTED_CATEGORIES,
                  duration: "7d",
                  password: "",
                });
                setConsentPasswordError(null);
                setConsentCategoryError(null);
              }}
              onSelectDoctor={(d) => {
                setSelectedDoctorRow(d);
                setPrimaryDoctorId(d?.doctor_id ?? "");
                setConsentState({
                  decision: "no",
                  mode: "all",
                  categories: DEFAULT_SELECTED_CATEGORIES,
                  duration: "7d",
                  password: "",
                });
                setConsentPasswordError(null);
                setConsentCategoryError(null);
              }}
              onSkip={() => {
                setPrimaryHospitalId("");
                setPrimaryDoctorId("");
                setSelectedDoctorRow(null);
                void submitHealthCard(true);
              }}
            />

            {primaryDoctorId && (
              <PrimaryDoctorConsentCard
                idPrefix="reg"
                doctor={selectedDoctorRow}
                value={consentState}
                onChange={(next) => {
                  setConsentState(next);
                  setConsentPasswordError(null);
                  setConsentCategoryError(null);
                }}
                passwordError={consentPasswordError}
                categoryError={consentCategoryError}
              />
            )}

            <div className="space-y-4 border-t-2 border-[#D5EDE0] pt-5">
              <StepProgress currentStep={step} totalSteps={4} />
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => setStep(3)}
                  disabled={submitting}
                >
                  <ArrowLeft aria-hidden="true" />
                  <span>{t.common.back}</span>
                </BigButton>
                <BigButton type="submit" disabled={submitting}>
                  {submitting ? (
                    <Check aria-hidden="true" />
                  ) : (
                    <CreditCard aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? t.register.creatingCard
                      : t.register.submitCardButton}
                  </span>
                </BigButton>
              </div>
            </div>
          </form>
        </InfoCard>
      )}
    </PageContainer>
  );
}
