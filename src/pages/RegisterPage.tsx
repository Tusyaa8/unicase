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
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { HospitalRow, VerifiedDoctorViewRow } from "@/src/types/database";
import { cn } from "@/src/lib/utils";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function RegisterPage() {
  const { t, language } = useTranslation();
  const { isConfigured, user, profile, loading: authLoading, refreshProfile } =
    useAuth();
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

  // Step 3 fields (Health Card basics)
  const [bloodGroup, setBloodGroup] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [address, setAddress] = useState("");

  // Step 4 fields (Clinic & Doctor)
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [doctors, setDoctors] = useState<VerifiedDoctorViewRow[]>([]);
  const [primaryHospitalId, setPrimaryHospitalId] = useState("");
  const [primaryDoctorId, setPrimaryDoctorId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!authLoading && user && step === 1) {
      setStep(2);
      if (!addingFamilyCard && profile?.full_name && !patientName) {
        setPatientName(profile.full_name);
      }
      if (profile?.role === "guardian") {
        setAccountRole("guardian");
      }
    }
  }, [authLoading, user, step, profile, addingFamilyCard, patientName]);

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;

    Promise.all([
      supabase
        .from("hospitals")
        .select("id, name, city, state, address, phone, registration_no, is_demo")
        .order("name"),
      supabase
        .from("verified_doctors_view")
        .select(
          "doctor_id, display_name, specialty, is_demo, hospital_id, hospital_name, hospital_city, hospital_state"
        )
        .order("display_name"),
    ]).then(([hospRes, docRes]) => {
      if (!active) return;
      if (hospRes.data) setHospitals(hospRes.data as HospitalRow[]);
      if (docRes.data) setDoctors(docRes.data as VerifiedDoctorViewRow[]);
    });

    return () => {
      active = false;
    };
  }, [user]);

  const filteredDoctors = useMemo(() => {
    const seen = new Set<string>();
    return doctors.filter((doc) => {
      if (primaryHospitalId && doc.hospital_id !== primaryHospitalId) {
        return false;
      }
      if (seen.has(doc.doctor_id)) return false;
      seen.add(doc.doctor_id);
      return true;
    });
  }, [doctors, primaryHospitalId]);

  const todayIso = useMemo(() => new Date().toISOString().split("T")[0], []);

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
    setErrorMessage(null);
    const nextErrs: Record<string, string> = {};

    const trimmedEmail = email.trim();
    const trimmedName = accountName.trim();

    if (!trimmedName) {
      nextErrs.accountName = t.register.errors.nameRequired;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrs.email = t.register.errors.invalidEmail;
    }
    if (password.length < 8) {
      nextErrs.password = t.register.errors.passwordTooShort;
    }

    if (Object.keys(nextErrs).length > 0) {
      setFieldErrors(nextErrs);
      setErrorMessage(t.register.errors.fixBeforeContinuing);
      return;
    }
    setFieldErrors({});
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            role: accountRole,
            full_name: trimmedName,
            phone: phone.trim() || null,
            language,
          },
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          setErrorMessage(t.register.errors.accountExists);
        } else {
          setErrorMessage(t.register.errors.genericSignup);
        }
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
      setStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStep2Next = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const nextErrs: Record<string, string> = {};

    if (!patientName.trim()) {
      nextErrs.patientName = t.register.errors.nameRequired;
    }
    if (!dob) {
      nextErrs.dob = t.register.errors.dobRequired;
    } else if (dob > todayIso) {
      nextErrs.dob = t.register.errors.dobFuture;
    }

    if (Object.keys(nextErrs).length > 0) {
      setFieldErrors(nextErrs);
      setErrorMessage(t.register.errors.fixBeforeContinuing);
      return;
    }
    setFieldErrors({});
    setStep(3);
  };

  const handleStep3Next = (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!supabase || !user) return;

    setSubmitting(true);
    try {
      const effectiveRole = profile?.role ?? accountRole;
      const parsedHeight = heightCm.trim() ? Number(heightCm) : null;
      const parsedWeight = weightKg.trim() ? Number(weightKg) : null;

      // Never pass universal_id from client; Postgres BEFORE INSERT trigger generates it.
      const { data: createdPatient, error } = await supabase
        .from("patients")
        .insert({
          owner_user_id: user.id,
          guardian_user_id: effectiveRole === "guardian" ? user.id : null,
          full_name: patientName.trim(),
          dob,
          gender: gender || null,
          blood_group: bloodGroup || null,
          height_cm: parsedHeight,
          weight_kg: parsedWeight,
          address: address.trim() || null,
          primary_hospital_id: primaryHospitalId || null,
          primary_doctor_id: primaryDoctorId || null,
          is_minor: isMinor,
        })
        .select("id")
        .single();

      if (error || !createdPatient) {
        setErrorMessage(t.register.errors.genericCreateCard);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: createdPatient.id,
        action: "patient_card_created",
        details: { is_minor: isMinor },
      });

      navigate("/app");
    } finally {
      setSubmitting(false);
    }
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
    <PageContainer maxWidth="narrow">
      <div className="space-y-2">
        <h1 className="font-bold text-[#0B2E22]">{t.register.title}</h1>
        <p className="text-[1rem] text-[#1B4838]">{t.register.subtitle}</p>
      </div>

      <InfoCard>
        <StepProgress currentStep={step} totalSteps={4} />
      </InfoCard>

      {errorMessage && (
        <KindError
          title={t.register.errors.fixBeforeContinuing}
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
              optionalText={t.common.optional}
            >
              <Input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t.register.phonePlaceholder}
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
                onChange={(e) => setIsMinor(e.target.checked)}
                className="size-6 accent-[#17724B] shrink-0"
              />
              <span className="text-[1rem] font-bold text-[#0B2E22]">
                {t.register.isMinorLabel}
              </span>
            </label>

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

      {/* Step 4: Usual Hospital & Doctor (One-column) */}
      {step === 4 && (
        <InfoCard title={t.register.step4Title} description={t.register.step4Help}>
          <form onSubmit={handleCreateCard} className="space-y-6">
            <FormField
              id="reg-hospital"
              label={t.register.primaryHospitalLabel}
              optionalText={t.common.optional}
            >
              <select
                id="reg-hospital"
                value={primaryHospitalId}
                onChange={(e) => {
                  setPrimaryHospitalId(e.target.value);
                  setPrimaryDoctorId("");
                }}
                className="flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22]"
              >
                <option value="">{t.register.primaryHospitalNone}</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} — {h.city}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="reg-doctor"
              label={t.register.primaryDoctorLabel}
              optionalText={t.common.optional}
            >
              <select
                id="reg-doctor"
                value={primaryDoctorId}
                onChange={(e) => setPrimaryDoctorId(e.target.value)}
                className="flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22]"
              >
                <option value="">{t.register.primaryDoctorNone}</option>
                {filteredDoctors.map((doc) => (
                  <option key={doc.doctor_id} value={doc.doctor_id}>
                    {doc.display_name} — {doc.specialty}
                  </option>
                ))}
              </select>
            </FormField>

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
