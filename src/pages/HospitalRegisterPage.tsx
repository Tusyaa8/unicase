import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileUp,
  LogIn,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { RoleAccountSignupCard } from "@/src/components/auth/RoleAccountSignupCard";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { StepProgress } from "@/src/components/ui/step-progress";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { fetchDirectory } from "@/src/lib/directory";
import {
  ACCEPTED_CREDENTIAL_INPUT,
  buildCredentialFilePath,
  validateCredentialFile,
} from "@/src/lib/file-validation";
import {
  fetchMyHospitalApplications,
  submitHospitalApplicationRpc,
} from "@/src/lib/hospital-applications";
import { supabase } from "@/src/lib/supabase";
import type { HospitalApplicationRow, HospitalRow } from "@/src/types/database";

const NOT_LISTED_VALUE = "__not_listed__";

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

export function HospitalRegisterPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();

  const hr = t.pages.hospitalRegister;

  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [myApplications, setMyApplications] = useState<HospitalApplicationRow[]>([]);
  const [loading, setLoading] = useState(false);

  // 3-step form state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedChoice, setSelectedChoice] = useState<string>("");
  const [newHospitalName, setNewHospitalName] = useState("");
  const [city, setCity] = useState("Coimbatore");
  const [registrationNo, setRegistrationNo] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showInlineSignup, setShowInlineSignup] = useState(false);

  const isNotListed = selectedChoice === NOT_LISTED_VALUE;
  const selectedHospital = hospitals.find((h) => h.id === selectedChoice) ?? null;

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const [dirRes, appsRes] = await Promise.all([
        fetchDirectory(),
        fetchMyHospitalApplications(user.id),
      ]);
      setHospitals(dirRes.hospitals);
      setMyApplications(appsRes);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isConfigured && user) {
      void loadData();
    }
  }, [isConfigured, user, loadData]);

  useEffect(() => {
    if (profile?.full_name && !contactPerson) {
      setContactPerson(profile.full_name);
    }
    if (profile?.phone && !contactPhone) {
      setContactPhone(profile.phone);
    }
    if (user?.email && !contactEmail) {
      setContactEmail(user.email);
    }
  }, [
    profile?.full_name,
    profile?.phone,
    user?.email,
    contactPerson,
    contactPhone,
    contactEmail,
  ]);

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSelectHospitalChange = (val: string) => {
    setSelectedChoice(val);
    clearFieldError("hospitalChoice");
    clearFieldError("newHospitalName");
    clearFieldError("city");

    if (val && val !== NOT_LISTED_VALUE) {
      const match = hospitals.find((h) => h.id === val);
      if (match) {
        setCity(match.city);
        if (match.registration_no && !match.registration_no.startsWith("DEMO-")) {
          setRegistrationNo(match.registration_no);
        }
      }
    } else if (val === NOT_LISTED_VALUE) {
      setRegistrationNo("");
    }
  };

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!selectedChoice) {
      errors.hospitalChoice = hr.errors.chooseHospital;
    } else if (isNotListed) {
      if (newHospitalName.trim().length < 2) {
        errors.newHospitalName = hr.errors.newHospitalRequired;
      }
      if (city.trim().length < 2) {
        errors.city = hr.errors.cityRequired;
      }
    }
    if (registrationNo.trim().length < 2) {
      errors.registrationNo = hr.errors.regNoRequired;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return false;
    }
    setFieldErrors({});
    setErrorMsg(null);
    return true;
  };

  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {};
    if (contactPerson.trim().length < 2) {
      errors.contactPerson = hr.errors.contactPersonRequired;
    }
    if (contactPhone.trim().length < 5) {
      errors.contactPhone = hr.errors.contactPhoneRequired;
    }
    const emailClean = contactEmail.trim();
    if (!emailClean || !emailClean.includes("@") || !emailClean.includes(".")) {
      errors.contactEmail = hr.errors.contactEmailRequired;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return false;
    }
    setFieldErrors({});
    setErrorMsg(null);
    return true;
  };

  const validateStep3 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!docFile) {
      errors.docFile = hr.errors.documentRequired;
    } else {
      const check = validateCredentialFile(docFile);
      if (!check.ok) {
        errors.docFile =
          check.reason === "too_large"
            ? t.records.upload.errors.tooLarge
                .replace("{name}", docFile.name)
                .replace("{size}", check.sizeMb)
            : t.records.upload.errors.unsupportedType.replace("{name}", docFile.name);
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return false;
    }
    setFieldErrors({});
    setErrorMsg(null);
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    if (!validateStep3() || !docFile) return;

    const check = validateCredentialFile(docFile);
    if (!check.ok) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const docPath = buildCredentialFilePath(user.id, check.safeName);
      const { error: uploadErr } = await supabase.storage
        .from("credentials")
        .upload(docPath, docFile, {
          contentType: check.resolvedMime,
          upsert: false,
        });

      if (uploadErr) {
        setErrorMsg(
          t.records.upload.errors.uploadFailed.replace("{name}", docFile.name)
        );
        return;
      }

      await submitHospitalApplicationRpc({
        mode: isNotListed ? "new" : "existing",
        hospitalId: isNotListed ? null : selectedChoice,
        newHospitalName: isNotListed ? newHospitalName.trim() : "",
        city: isNotListed ? city.trim() : selectedHospital?.city ?? city.trim(),
        registrationNo: registrationNo.trim(),
        contactPerson: contactPerson.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        documentPath: docPath,
      });

      showToast(hr.pendingBanner, "success");
      await loadData();
    } catch {
      setErrorMsg(hr.errors.submitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="font-bold text-[#0B2E22] break-words">{hr.title}</h1>
          <p className="text-[1rem] text-[#1B4838] break-words">{hr.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loading) {
    return (
      <PageContainer maxWidth="narrow">
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (!user) {
    const gate = t.authGates.hospitalRegister;
    return (
      <PageContainer className="py-8 sm:py-12 space-y-8">
        <div className="max-w-3xl space-y-4 min-w-0">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#76B292] bg-[#EAF6EF] px-3 py-1.5 text-[0.9rem] font-medium text-[#17724B]">
            <Building2 className="size-4 shrink-0" aria-hidden="true" />
            <span>{gate.eyebrow}</span>
          </span>
          <h1 className="font-semibold tracking-tight text-[#0B2E22] break-words">
            {gate.title}
          </h1>
          <p className="text-[1.05rem] text-[#1B4838] leading-relaxed break-words">
            {hr.subtitle}
          </p>
        </div>

        {showInlineSignup ? (
          <div className="max-w-2xl">
            <RoleAccountSignupCard
              role="hospital"
              loginHref="/login?role=hospital"
              onBack={() => setShowInlineSignup(false)}
              onSuccess={() => setShowInlineSignup(false)}
            />
          </div>
        ) : (
          <Card className="max-w-3xl border border-[#76B292]">
            <CardContent className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
                  <Building2 className="size-7" aria-hidden="true" />
                </span>
                <div className="space-y-2 min-w-0 flex-1">
                  <h2 className="text-[1.3rem] font-semibold text-[#0B2E22] break-words">
                    {gate.title}
                  </h2>
                  <p className="text-[1rem] text-[#1B4838] leading-relaxed break-words">
                    {gate.body}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-1">
                <BigButton asChild variant="default">
                  <Link to="/login?role=hospital">
                    <LogIn aria-hidden="true" />
                    <span>{t.nav.signIn}</span>
                  </Link>
                </BigButton>
                <BigButton
                  type="button"
                  variant="outline"
                  onClick={() => setShowInlineSignup(true)}
                >
                  <UserPlus aria-hidden="true" />
                  <span>{gate.secondaryCta}</span>
                </BigButton>
              </div>
            </CardContent>
          </Card>
        )}

        <section aria-labelledby="hosp-steps-heading" className="space-y-4 min-w-0">
          <h2
            id="hosp-steps-heading"
            className="text-[1.25rem] font-semibold text-[#0B2E22] break-words"
          >
            {gate.stepsTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 min-w-0">
            {gate.steps.map((step) => (
              <Card
                key={step.number}
                className="border border-[#76B292] bg-white"
              >
                <CardContent className="p-5 sm:p-6 space-y-3 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#17724B] text-[0.95rem] font-semibold text-white"
                    >
                      {step.number}
                    </span>
                    <h3 className="text-[1.05rem] font-semibold text-[#0B2E22] break-words">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-[0.95rem] text-[#1B4838] leading-relaxed break-words">
                    {step.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <p className="text-[0.9rem] text-[#1B4838] rounded-xl border border-[#B5DAC6] bg-[#EAF6EF] px-4 py-3 max-w-3xl break-words">
          {t.landing.footerDemoNotice}
        </p>
      </PageContainer>
    );
  }

  const latestApplication = myApplications[0] ?? null;

  if (profile?.role === "hospital_admin" || latestApplication?.status === "approved") {
    return (
      <PageContainer maxWidth="narrow" className="space-y-6">
        <h1 className="font-bold text-[#0B2E22] break-words">{hr.title}</h1>
        <InfoCard
          title={hr.approvedTitle}
          icon={<CheckCircle2 className="size-6 text-[#17724B]" aria-hidden="true" />}
        >
          <div className="space-y-4">
            <p className="text-[1rem] text-[#1B4838] break-words">
              {hr.approvedBody}
            </p>
            <BigButton asChild variant="default">
              <Link to="/admin">
                <ShieldCheck aria-hidden="true" />
                <span>{hr.openAdminCta}</span>
              </Link>
            </BigButton>
          </div>
        </InfoCard>
      </PageContainer>
    );
  }

  if (latestApplication?.status === "pending") {
    return (
      <PageContainer maxWidth="narrow" className="space-y-6">
        <h1 className="font-bold text-[#0B2E22] break-words">{hr.title}</h1>
        <WaitingStatus message={hr.pendingBanner} />
        <InfoCard
          title={
            latestApplication.hospitals?.name ??
            latestApplication.new_hospital_name ??
            hr.title
          }
          icon={<Building2 className="size-6 text-[#17724B]" aria-hidden="true" />}
        >
          <dl className="space-y-2 text-[0.95rem] text-[#1B4838]">
            <div>
              <dt className="font-semibold text-[#0B2E22]">{hr.cityLabel}</dt>
              <dd className="break-words">{latestApplication.city}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#0B2E22]">
                {hr.registrationNoLabel}
              </dt>
              <dd className="break-words">{latestApplication.registration_no}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#0B2E22]">
                {hr.contactPersonLabel}
              </dt>
              <dd className="break-words">
                {latestApplication.contact_person} · {latestApplication.contact_phone}
              </dd>
            </div>
          </dl>
        </InfoCard>
      </PageContainer>
    );
  }

  const currentStepTitle =
    step === 1 ? hr.step1Title : step === 2 ? hr.step2Title : hr.step3Title;

  return (
    <PageContainer maxWidth="narrow" className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-bold text-[#0B2E22] break-words">{hr.title}</h1>
        <p className="text-[1rem] text-[#1B4838] break-words">{hr.subtitle}</p>
      </div>

      {latestApplication?.status === "rejected" && (
        <div className="space-y-2">
          <AllergyWarning
            message={`${hr.rejectedTitle}${
              latestApplication.rejection_reason
                ? ` — ${hr.rejectedReasonLabel}: ${latestApplication.rejection_reason}`
                : ""
            }`}
          />
          <p className="text-[0.95rem] text-[#1B4838] break-words">
            {hr.reapplyHint}
          </p>
        </div>
      )}

      <StepProgress currentStep={step} totalSteps={3} />

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <InfoCard
        title={currentStepTitle}
        icon={<Building2 className="size-6 text-[#17724B]" aria-hidden="true" />}
      >
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {step === 1 && (
            <>
              <FormField
                id="hosp-choice"
                label={hr.hospitalChoiceLabel}
                required
                error={fieldErrors.hospitalChoice}
              >
                <select
                  id="hosp-choice"
                  value={selectedChoice}
                  onChange={(e) => handleSelectHospitalChange(e.target.value)}
                  className={selectClasses}
                  required
                >
                  <option value="">{hr.hospitalChoicePlaceholder}</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.area ? `${h.area}, ` : ""}
                      {h.city})
                    </option>
                  ))}
                  <option value={NOT_LISTED_VALUE}>{hr.notListedOption}</option>
                </select>
              </FormField>

              {isNotListed && (
                <>
                  <FormField
                    id="hosp-new-name"
                    label={hr.newHospitalNameLabel}
                    required
                    error={fieldErrors.newHospitalName}
                  >
                    <Input
                      id="hosp-new-name"
                      value={newHospitalName}
                      onChange={(e) => {
                        setNewHospitalName(e.target.value);
                        clearFieldError("newHospitalName");
                      }}
                      placeholder={hr.newHospitalNamePlaceholder}
                      required
                    />
                  </FormField>

                  <FormField
                    id="hosp-city"
                    label={hr.cityLabel}
                    required
                    error={fieldErrors.city}
                  >
                    <Input
                      id="hosp-city"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        clearFieldError("city");
                      }}
                      placeholder={hr.cityPlaceholder}
                      required
                    />
                  </FormField>
                </>
              )}

              <FormField
                id="hosp-reg-no"
                label={hr.registrationNoLabel}
                required
                error={fieldErrors.registrationNo}
              >
                <Input
                  id="hosp-reg-no"
                  value={registrationNo}
                  onChange={(e) => {
                    setRegistrationNo(e.target.value);
                    clearFieldError("registrationNo");
                  }}
                  placeholder={hr.registrationNoPlaceholder}
                  required
                />
              </FormField>
            </>
          )}

          {step === 2 && (
            <>
              <FormField
                id="hosp-contact-person"
                label={hr.contactPersonLabel}
                required
                error={fieldErrors.contactPerson}
              >
                <Input
                  id="hosp-contact-person"
                  value={contactPerson}
                  onChange={(e) => {
                    setContactPerson(e.target.value);
                    clearFieldError("contactPerson");
                  }}
                  placeholder={hr.contactPersonPlaceholder}
                  required
                />
              </FormField>

              <FormField
                id="hosp-contact-phone"
                label={hr.contactPhoneLabel}
                required
                error={fieldErrors.contactPhone}
              >
                <Input
                  id="hosp-contact-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => {
                    setContactPhone(e.target.value);
                    clearFieldError("contactPhone");
                  }}
                  placeholder={hr.contactPhonePlaceholder}
                  required
                />
              </FormField>

              <FormField
                id="hosp-contact-email"
                label={hr.contactEmailLabel}
                required
                error={fieldErrors.contactEmail}
              >
                <Input
                  id="hosp-contact-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    clearFieldError("contactEmail");
                  }}
                  placeholder={hr.contactEmailPlaceholder}
                  required
                />
              </FormField>
            </>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 space-y-1.5 text-[0.95rem] text-[#0B2E22]">
                <p className="font-semibold break-words">
                  {isNotListed ? newHospitalName : selectedHospital?.name} (
                  {isNotListed ? city : selectedHospital?.city ?? city})
                </p>
                <p className="text-[#1B4838] break-words">
                  {hr.registrationNoLabel}: {registrationNo}
                </p>
                <p className="text-[#1B4838] break-words">
                  {contactPerson} · {contactPhone} · {contactEmail}
                </p>
              </div>

              <FormField
                id="hosp-reg-doc"
                label={hr.documentLabel}
                hint={hr.documentHint}
                required
                error={fieldErrors.docFile}
              >
                <Input
                  id="hosp-reg-doc"
                  type="file"
                  accept={ACCEPTED_CREDENTIAL_INPUT}
                  onChange={(e) => {
                    setDocFile(e.target.files?.[0] ?? null);
                    clearFieldError("docFile");
                  }}
                  className="py-3"
                  required
                />
              </FormField>

              {docFile && (
                <p className="text-[0.95rem] font-medium text-[#17724B] break-words">
                  {hr.documentSelected}: {docFile.name}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-3">
            {step > 1 ? (
              <BigButton
                type="button"
                variant="outline"
                onClick={() => {
                  setFieldErrors({});
                  setErrorMsg(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
              >
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.back}</span>
              </BigButton>
            ) : (
              <BigButton asChild variant="outline">
                <Link to="/for-hospitals">
                  <ArrowLeft aria-hidden="true" />
                  <span>{hr.secondaryCta}</span>
                </Link>
              </BigButton>
            )}

            {step < 3 ? (
              <BigButton type="button" variant="default" onClick={handleNext}>
                <span>{t.common.next}</span>
                <ArrowRight aria-hidden="true" />
              </BigButton>
            ) : (
              <BigButton type="submit" variant="default" disabled={submitting}>
                <FileUp aria-hidden="true" />
                <span>{submitting ? hr.submittingButton : hr.submitButton}</span>
              </BigButton>
            )}
          </div>
        </form>
      </InfoCard>
    </PageContainer>
  );
}
