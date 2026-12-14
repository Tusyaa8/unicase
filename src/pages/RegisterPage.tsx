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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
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

  // If user is already signed in, jump straight to Step 2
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

  // Load hospitals and verified doctors once signed in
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
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.register.title}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.register.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    const trimmedName = accountName.trim();

    if (!trimmedName) {
      setErrorMessage(t.register.errors.nameRequired);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage(t.register.errors.invalidEmail);
      return;
    }
    if (password.length < 8) {
      setErrorMessage(t.register.errors.passwordTooShort);
      return;
    }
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

    if (!patientName.trim()) {
      setErrorMessage(t.register.errors.nameRequired);
      return;
    }
    if (!dob) {
      setErrorMessage(t.register.errors.dobRequired);
      return;
    }
    if (dob > todayIso) {
      setErrorMessage(t.register.errors.dobFuture);
      return;
    }
    setStep(3);
  };

  const handleStep3Next = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (heightCm.trim()) {
      const h = Number(heightCm);
      if (Number.isNaN(h) || h < 30 || h > 250) {
        setErrorMessage(t.register.errors.invalidMeasurements);
        return;
      }
    }
    if (weightKg.trim()) {
      const w = Number(weightKg);
      if (Number.isNaN(w) || w < 1 || w > 300) {
        setErrorMessage(t.register.errors.invalidMeasurements);
        return;
      }
    }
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
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 space-y-6">
        <Card className="text-center">
          <CardContent className="flex flex-col items-center py-10 px-6 sm:px-10">
            <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-[#CFEBDD] text-[#0F3D2E]">
              <MailCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F3D2E] mb-3">
              {t.register.confirmEmailTitle}
            </h1>
            <p className="max-w-md text-base text-[#2A5C4A] leading-relaxed mb-7">
              {t.register.confirmEmailBody}
            </p>
            <Button asChild size="lg">
              <Link to="/login">
                <span>{t.register.goToSignIn}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.register.title}</h1>
        <p className="text-lg text-[#2A5C4A]">{t.register.subtitle}</p>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <StepProgress currentStep={step} totalSteps={4} />
        </CardContent>
      </Card>

      {errorMessage && (
        <KindError
          title={t.register.errors.fixBeforeContinuing}
          description={errorMessage}
        />
      )}

      {/* Step 1: Account & Role */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.register.step1Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">{t.register.step1Help}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep1Submit} className="space-y-6" noValidate>
              <div className="space-y-3">
                <Label>{t.register.whoIsThisFor}</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setAccountRole("patient")}
                    aria-pressed={accountRole === "patient"}
                    className={cn(
                      "flex min-h-[72px] items-start gap-3.5 rounded-xl border p-4 text-left transition-colors cursor-pointer",
                      accountRole === "patient"
                        ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                        : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
                    )}
                  >
                    <User
                      className="mt-0.5 size-6 shrink-0 text-[#1F8A5B]"
                      aria-hidden="true"
                    />
                    <span className="space-y-1">
                      <span className="block text-base font-bold">
                        {t.register.rolePatientLabel}
                      </span>
                      <span className="block text-sm text-[#2A5C4A]">
                        {t.register.rolePatientDesc}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountRole("guardian")}
                    aria-pressed={accountRole === "guardian"}
                    className={cn(
                      "flex min-h-[72px] items-start gap-3.5 rounded-xl border p-4 text-left transition-colors cursor-pointer",
                      accountRole === "guardian"
                        ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                        : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
                    )}
                  >
                    <Users
                      className="mt-0.5 size-6 shrink-0 text-[#1F8A5B]"
                      aria-hidden="true"
                    />
                    <span className="space-y-1">
                      <span className="block text-base font-bold">
                        {t.register.roleGuardianLabel}
                      </span>
                      <span className="block text-sm text-[#2A5C4A]">
                        {t.register.roleGuardianDesc}
                      </span>
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-account-name">
                  {t.register.yourNameLabel}
                </Label>
                <Input
                  id="reg-account-name"
                  type="text"
                  autoComplete="name"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder={t.register.yourNamePlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-phone">
                  {t.register.phoneLabel}{" "}
                  <span className="font-normal text-[#2A5C4A]">
                    ({t.common.optional})
                  </span>
                </Label>
                <Input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.register.phonePlaceholder}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-email">{t.register.emailLabel}</Label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.register.emailPlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-password">{t.register.passwordLabel}</Label>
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
                <p className="text-sm text-[#2A5C4A]">
                  {t.register.passwordHint}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="w-full sm:w-auto"
                >
                  <span>
                    {submitting
                      ? t.register.creatingAccount
                      : t.register.createAccountButton}
                  </span>
                  <ArrowRight aria-hidden="true" />
                </Button>

                <Link
                  to="/login"
                  className="inline-flex min-h-[48px] items-center text-base font-semibold text-[#1F8A5B] hover:underline underline-offset-4"
                >
                  {t.register.alreadyHaveAccount}
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 2: About the patient */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.register.step2Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">{t.register.step2Help}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep2Next} className="space-y-6" noValidate>
              <div className="space-y-2">
                <Label htmlFor="reg-patient-name">
                  {t.register.patientNameLabel}
                </Label>
                <Input
                  id="reg-patient-name"
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder={t.register.patientNamePlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-dob">{t.register.dobLabel}</Label>
                <Input
                  id="reg-dob"
                  type="date"
                  max={todayIso}
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>{t.register.genderLabel}</Label>
                <div className="grid grid-cols-2 gap-3">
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
                        "flex min-h-[48px] items-center justify-center rounded-xl border px-4 py-2.5 text-base font-semibold transition-colors cursor-pointer",
                        gender === opt.value
                          ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                          : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex min-h-[52px] items-center gap-3.5 rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] px-4 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMinor}
                  onChange={(e) => setIsMinor(e.target.checked)}
                  className="size-5 accent-[#1F8A5B]"
                />
                <span className="text-base font-semibold text-[#0F3D2E]">
                  {t.register.isMinorLabel}
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button type="submit" size="lg">
                  <span>{t.common.next}</span>
                  <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Health Card basics */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.register.step3Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">{t.register.step3Help}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleStep3Next} className="space-y-6" noValidate>
              <div className="space-y-2">
                <Label>
                  {t.register.bloodGroupLabel}{" "}
                  <span className="font-normal text-[#2A5C4A]">
                    ({t.common.optional})
                  </span>
                </Label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setBloodGroup(bloodGroup === bg ? "" : bg)}
                      aria-pressed={bloodGroup === bg}
                      className={cn(
                        "flex min-h-[48px] items-center justify-center rounded-xl border px-3 py-2 text-base font-bold transition-colors cursor-pointer",
                        bloodGroup === bg
                          ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                          : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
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
                      "col-span-2 sm:col-span-2 flex min-h-[48px] items-center justify-center rounded-xl border px-3 py-2 text-base font-semibold transition-colors cursor-pointer",
                      bloodGroup === ""
                        ? "border-[#1F8A5B] bg-[#CFEBDD] text-[#0F3D2E]"
                        : "border-[#B8DEC9] bg-white text-[#0F3D2E] hover:bg-[#EAF6EF]"
                    )}
                  >
                    {t.register.bloodGroupUnsure}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-height">
                    {t.register.heightLabel}{" "}
                    <span className="font-normal text-[#2A5C4A]">
                      ({t.common.optional})
                    </span>
                  </Label>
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-weight">
                    {t.register.weightLabel}{" "}
                    <span className="font-normal text-[#2A5C4A]">
                      ({t.common.optional})
                    </span>
                  </Label>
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
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-address">
                  {t.register.addressLabel}{" "}
                  <span className="font-normal text-[#2A5C4A]">
                    ({t.common.optional})
                  </span>
                </Label>
                <Input
                  id="reg-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.register.addressPlaceholder}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(2)}
                >
                  <ArrowLeft aria-hidden="true" />
                  <span>{t.common.back}</span>
                </Button>
                <Button type="submit" size="lg">
                  <span>{t.common.next}</span>
                  <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Usual Hospital & Doctor */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>{t.register.step4Title}</CardTitle>
            <p className="text-base text-[#2A5C4A]">{t.register.step4Help}</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCard} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="reg-hospital">
                  {t.register.primaryHospitalLabel}
                </Label>
                <select
                  id="reg-hospital"
                  value={primaryHospitalId}
                  onChange={(e) => {
                    setPrimaryHospitalId(e.target.value);
                    setPrimaryDoctorId("");
                  }}
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B]"
                >
                  <option value="">{t.register.primaryHospitalNone}</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} — {h.city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reg-doctor">
                  {t.register.primaryDoctorLabel}
                </Label>
                <select
                  id="reg-doctor"
                  value={primaryDoctorId}
                  onChange={(e) => setPrimaryDoctorId(e.target.value)}
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#1F8A5B]"
                >
                  <option value="">{t.register.primaryDoctorNone}</option>
                  {filteredDoctors.map((doc) => (
                    <option key={doc.doctor_id} value={doc.doctor_id}>
                      {doc.display_name} — {doc.specialty}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(3)}
                  disabled={submitting}
                >
                  <ArrowLeft aria-hidden="true" />
                  <span>{t.common.back}</span>
                </Button>
                <Button type="submit" size="lg" disabled={submitting}>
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
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
