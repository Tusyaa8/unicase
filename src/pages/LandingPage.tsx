import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  HeartHandshake,
  QrCode,
  Search,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { StepProgress } from "@/src/components/ui/step-progress";
import { ConsentButtons } from "@/src/components/ui/consent-buttons";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { useTranslation } from "@/src/i18n/LanguageContext";

const HERO_IMAGE_PATH = "/src/assets/images/unicase_care_hero_1797254143889.jpg";

export function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [imageFailed, setImageFailed] = useState(false);
  const [consentChoice, setConsentChoice] = useState<"allow" | "deny" | null>(
    null
  );
  const [doctorQuery, setDoctorQuery] = useState("");

  const handleDoctorSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(
      doctorQuery.trim()
        ? `/doctor?q=${encodeURIComponent(doctorQuery.trim())}`
        : "/doctor"
    );
  };

  return (
    <PageContainer className="py-8 sm:py-12 space-y-12 sm:space-y-16">
      {/* Section 1: Hero */}
      <section aria-labelledby="hero-heading" className="min-w-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch min-w-0">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5 min-w-0">
            <h1
              id="hero-heading"
              className="font-bold tracking-tight text-[#0B2E22]"
            >
              {t.landing.heroTitle}
            </h1>
            <p className="text-[1rem] text-[#1B4838] leading-relaxed">
              {t.landing.heroSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-2 min-w-0">
              <BigButton asChild variant="default">
                <Link to="/register">
                  <CreditCard aria-hidden="true" />
                  <span>{t.landing.primaryCta}</span>
                </Link>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/doctor">
                  <Stethoscope aria-hidden="true" />
                  <span>{t.landing.secondaryCta}</span>
                </Link>
              </BigButton>
            </div>
          </div>

          <div className="lg:col-span-6 flex min-w-0">
            <div className="w-full min-w-0 overflow-hidden rounded-2xl border-2 border-[#76B292] bg-white shadow-xs">
              {!imageFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt={t.landing.heroImageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full min-h-[240px] object-cover aspect-[4/3]"
                />
              ) : (
                <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-4 bg-[#D5EDE0] p-6 text-center text-[#0B2E22]">
                  <HeartHandshake className="size-12 text-[#17724B]" aria-hidden="true" />
                  <p className="text-[1.15rem] font-bold">
                    {t.landing.heroImageFallbackTitle}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: For Patients & Families */}
      <section aria-labelledby="patients-heading" className="space-y-6 min-w-0">
        <div className="space-y-2 min-w-0">
          <h2 id="patients-heading" className="font-bold text-[#0B2E22]">
            {t.landing.patientSectionTitle}
          </h2>
          <p className="text-[1rem] text-[#1B4838]">
            {t.landing.patientSectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 min-w-0">
          <InfoCard
            title={t.landing.patientCards.healthCardTitle}
            icon={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
                <CreditCard className="size-5" aria-hidden="true" />
              </span>
            }
          >
            <p className="text-[1rem] text-[#0B2E22] leading-relaxed">
              {t.landing.patientCards.healthCardDesc}
            </p>
          </InfoCard>

          <InfoCard
            title={t.landing.patientCards.recordsTitle}
            icon={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
                <FileText className="size-5" aria-hidden="true" />
              </span>
            }
          >
            <p className="text-[1rem] text-[#0B2E22] leading-relaxed">
              {t.landing.patientCards.recordsDesc}
            </p>
          </InfoCard>

          <InfoCard
            title={t.landing.patientCards.shareTitle}
            icon={
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>
            }
          >
            <p className="text-[1rem] text-[#0B2E22] leading-relaxed">
              {t.landing.patientCards.shareDesc}
            </p>
          </InfoCard>
        </div>
      </section>

      {/* Section 3: For Doctors & Clear UI Patterns */}
      <section aria-labelledby="doctors-heading" className="min-w-0">
        <InfoCard>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0">
            {/* Left: Doctor workflow (one-column form) */}
            <div className="lg:col-span-6 space-y-6 min-w-0">
              <div className="space-y-2">
                <h2 id="doctors-heading" className="font-bold text-[#0B2E22]">
                  {t.landing.doctorSectionTitle}
                </h2>
                <p className="text-[1rem] text-[#1B4838]">
                  {t.landing.doctorSectionSubtitle}
                </p>
              </div>

              <form onSubmit={handleDoctorSearch} className="space-y-4">
                <FormField
                  id="landing-doctor-search"
                  label={t.landing.doctorSearchLabel}
                >
                  <Input
                    id="landing-doctor-search"
                    value={doctorQuery}
                    onChange={(e) => setDoctorQuery(e.target.value)}
                    placeholder={t.landing.doctorSearchPlaceholder}
                  />
                </FormField>

                <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                  <BigButton type="submit" variant="outline">
                    <Search aria-hidden="true" />
                    <span>{t.landing.doctorSearchButton}</span>
                  </BigButton>

                  <BigButton asChild variant="outline">
                    <Link to="/scan">
                      <QrCode aria-hidden="true" />
                      <span>{t.landing.doctorScanButton}</span>
                    </Link>
                  </BigButton>
                </div>
              </form>

              <ul className="space-y-3 border-t-2 border-[#D5EDE0] pt-5">
                {[
                  t.landing.doctorBenefits.first,
                  t.landing.doctorBenefits.second,
                  t.landing.doctorBenefits.third,
                ].map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-3 text-[1rem] text-[#0B2E22]"
                  >
                    <CheckCircle2
                      className="mt-1 size-5 shrink-0 text-[#17724B]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Design system preview */}
            <div className="lg:col-span-6 space-y-6 lg:border-l-2 lg:border-[#D5EDE0] lg:pl-8 min-w-0">
              <h3 className="text-[1.2rem] font-bold text-[#0B2E22]">
                {t.landing.designSystemTitle}
              </h3>

              <div className="space-y-3.5 pb-5 border-b-2 border-[#D5EDE0]">
                <p className="text-[1rem] font-bold text-[#0B2E22]">
                  {t.landing.consentDemoPrompt}
                </p>
                <ConsentButtons
                  selected={consentChoice}
                  onAllow={() => setConsentChoice("allow")}
                  onDeny={() => setConsentChoice("deny")}
                />
                {consentChoice === "allow" && (
                  <p className="text-[1rem] font-semibold text-[#17724B]">
                    {t.landing.consentDemoSelectedAllow}
                  </p>
                )}
                {consentChoice === "deny" && (
                  <p className="text-[1rem] font-semibold text-[#0B2E22]">
                    {t.landing.consentDemoSelectedDeny}
                  </p>
                )}
              </div>

              <div className="space-y-3 pb-5 border-b-2 border-[#D5EDE0]">
                <p className="text-[1rem] text-[#1B4838]">
                  {t.landing.stepDemoTitle}
                </p>
                <StepProgress currentStep={2} totalSteps={4} />
              </div>

              <div className="space-y-3.5">
                <AllergyWarning message={t.landing.allergyDemoText} />
                <WaitingStatus message={t.landing.waitingDemoText} />
              </div>
            </div>
          </div>
        </InfoCard>
      </section>
    </PageContainer>
  );
}
