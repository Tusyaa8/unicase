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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 space-y-16 sm:space-y-20">
      {/* Section 1: Hero */}
      <section aria-labelledby="hero-heading">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <h1
              id="hero-heading"
              className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#0F3D2E] leading-[1.18]"
            >
              {t.landing.heroTitle}
            </h1>
            <p className="text-lg text-[#2A5C4A] leading-relaxed max-w-xl">
              {t.landing.heroSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
              <Button asChild size="lg">
                <Link to="/register">
                  <CreditCard aria-hidden="true" />
                  <span>{t.landing.primaryCta}</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link to="/doctor">
                  <Stethoscope aria-hidden="true" />
                  <span>{t.landing.secondaryCta}</span>
                </Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full overflow-hidden rounded-2xl border border-[#B8DEC9] bg-white shadow-xs">
              {!imageFailed ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt={t.landing.heroImageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full min-h-[260px] object-cover aspect-[4/3]"
                />
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-4 bg-[#CFEBDD] p-8 text-center text-[#0F3D2E]">
                  <HeartHandshake className="size-12 text-[#1F8A5B]" aria-hidden="true" />
                  <p className="text-xl font-bold">
                    {t.landing.heroImageFallbackTitle}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: For Patients & Families */}
      <section aria-labelledby="patients-heading" className="space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <h2
            id="patients-heading"
            className="text-2xl sm:text-3xl font-bold text-[#0F3D2E]"
          >
            {t.landing.patientSectionTitle}
          </h2>
          <p className="text-base sm:text-lg text-[#2A5C4A]">
            {t.landing.patientSectionSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-[#CFEBDD] text-[#0F3D2E]">
                <CreditCard className="size-6 text-[#1F8A5B]" aria-hidden="true" />
              </div>
              <CardTitle>{t.landing.patientCards.healthCardTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base text-[#2A5C4A] leading-relaxed">
                {t.landing.patientCards.healthCardDesc}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-[#CFEBDD] text-[#0F3D2E]">
                <FileText className="size-6 text-[#1F8A5B]" aria-hidden="true" />
              </div>
              <CardTitle>{t.landing.patientCards.recordsTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base text-[#2A5C4A] leading-relaxed">
                {t.landing.patientCards.recordsDesc}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-[#CFEBDD] text-[#0F3D2E]">
                <ShieldCheck className="size-6 text-[#1F8A5B]" aria-hidden="true" />
              </div>
              <CardTitle>{t.landing.patientCards.shareTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base text-[#2A5C4A] leading-relaxed">
                {t.landing.patientCards.shareDesc}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Section 3: For Doctors & Clear UI Patterns */}
      <section aria-labelledby="doctors-heading">
        <Card>
          <CardContent className="p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left: Doctor workflow */}
              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-2.5">
                  <h2
                    id="doctors-heading"
                    className="text-2xl sm:text-3xl font-bold text-[#0F3D2E]"
                  >
                    {t.landing.doctorSectionTitle}
                  </h2>
                  <p className="text-base sm:text-lg text-[#2A5C4A]">
                    {t.landing.doctorSectionSubtitle}
                  </p>
                </div>

                <form onSubmit={handleDoctorSearch} className="space-y-3">
                  <Label htmlFor="landing-doctor-search">
                    {t.landing.doctorSearchLabel}
                  </Label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Input
                      id="landing-doctor-search"
                      value={doctorQuery}
                      onChange={(e) => setDoctorQuery(e.target.value)}
                      placeholder={t.landing.doctorSearchPlaceholder}
                      className="flex-1"
                    />
                    <Button type="submit" className="shrink-0">
                      <Search aria-hidden="true" />
                      <span>{t.landing.doctorSearchButton}</span>
                    </Button>
                  </div>
                </form>

                <div>
                  <Button asChild variant="secondary">
                    <Link to="/scan">
                      <QrCode aria-hidden="true" />
                      <span>{t.landing.doctorScanButton}</span>
                    </Link>
                  </Button>
                </div>

                <ul className="space-y-3 border-t border-[#CFEBDD] pt-6">
                  {[
                    t.landing.doctorBenefits.first,
                    t.landing.doctorBenefits.second,
                    t.landing.doctorBenefits.third,
                  ].map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-3 text-base text-[#0F3D2E]"
                    >
                      <CheckCircle2
                        className="mt-1 size-5 shrink-0 text-[#1F8A5B]"
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right: Design system preview (consent, steps, allergy & waiting) */}
              <div className="lg:col-span-6 space-y-6 lg:border-l lg:border-[#CFEBDD] lg:pl-10">
                <h3 className="text-xl font-bold text-[#0F3D2E]">
                  {t.landing.designSystemTitle}
                </h3>

                {/* Consent choice preview */}
                <div className="space-y-3.5 pb-6 border-b border-[#CFEBDD]">
                  <p className="text-base font-semibold text-[#0F3D2E]">
                    {t.landing.consentDemoPrompt}
                  </p>
                  <ConsentButtons
                    selected={consentChoice}
                    onAllow={() => setConsentChoice("allow")}
                    onDeny={() => setConsentChoice("deny")}
                  />
                  {consentChoice === "allow" && (
                    <p className="text-base font-medium text-[#1F8A5B]">
                      {t.landing.consentDemoSelectedAllow}
                    </p>
                  )}
                  {consentChoice === "deny" && (
                    <p className="text-base font-medium text-[#2A5C4A]">
                      {t.landing.consentDemoSelectedDeny}
                    </p>
                  )}
                </div>

                {/* Step progress preview */}
                <div className="space-y-3 pb-6 border-b border-[#CFEBDD]">
                  <p className="text-base text-[#2A5C4A]">
                    {t.landing.stepDemoTitle}
                  </p>
                  <StepProgress currentStep={2} totalSteps={4} />
                </div>

                {/* Semantic banners: coral only for allergies/warnings, amber for waiting */}
                <div className="space-y-3.5">
                  <AllergyWarning message={t.landing.allergyDemoText} />
                  <WaitingStatus message={t.landing.waitingDemoText} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
