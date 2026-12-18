import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  ClipboardCheck,
  ClipboardPlus,
  CreditCard,
  FileText,
  Lock,
  LogIn,
  LogOut,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import healthCardImg from "@/src/assets/images/feature_health_card_1797351442845.jpg";
import recordsImg from "@/src/assets/images/feature_your_records_1797351443503.jpg";
import stepReportsImg from "@/src/assets/images/how_step_upload_reports_1797351443508.jpg";
import stepConsentImg from "@/src/assets/images/how_step_consent_share_1797351443554.jpg";
import { PageContainer } from "@/src/components/ui/page-container";
import { InfoCard } from "@/src/components/ui/info-card";
import { Card, CardContent } from "@/src/components/ui/card";
import { BigButton } from "@/src/components/ui/big-button";
import { useAuth } from "@/src/context/AuthContext";
import { getHomePathForRole } from "@/src/context/RoleContext";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface RoleVisualFrameProps {
  src: string;
  alt: string;
  fallbackIcon: React.ReactNode;
  fallbackLabel: string;
}

function RoleVisualFrame({
  src,
  alt,
  fallbackIcon,
  fallbackLabel,
}: RoleVisualFrameProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#76B292] bg-gradient-to-br from-[#EAF6EF] to-[#D5EDE0] p-8 text-center text-[#0B2E22] aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[340px] w-full">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-white text-[#17724B]">
          {fallbackIcon}
        </span>
        <p className="text-[1rem] font-medium text-[#1B4838] break-words">
          {fallbackLabel}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#76B292] bg-[#EAF6EF] aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[340px] w-full">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="block w-full h-full object-cover"
      />
    </div>
  );
}

interface EntryPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  note: string;
  bullets: [string, string, string];
  featuresTitle: string;
  features: [
    { title: string; description: string },
    { title: string; description: string },
    { title: string; description: string },
  ];
  featureIcons: [React.ReactNode, React.ReactNode, React.ReactNode];
  howItWorksTitle: string;
  howItWorksSubtitle: string;
  steps: [
    { number: string; title: string; description: string },
    { number: string; title: string; description: string },
    { number: string; title: string; description: string },
  ];
  readyTitle: string;
  readyBody: string;
  icon: React.ReactNode;
  heroImage: string;
  heroImageAlt: string;
  primaryCta: string;
  primaryTo: string;
  primaryIcon: React.ReactNode;
  secondaryCta: string;
  secondaryTo: string;
  secondaryIcon: React.ReactNode;
}

function EntryPageLayout({
  eyebrow,
  title,
  subtitle,
  note,
  bullets,
  featuresTitle,
  features,
  featureIcons,
  howItWorksTitle,
  howItWorksSubtitle,
  steps,
  readyTitle,
  readyBody,
  icon,
  heroImage,
  heroImageAlt,
  primaryCta,
  primaryTo,
  primaryIcon,
  secondaryCta,
  secondaryTo,
  secondaryIcon,
}: EntryPageLayoutProps) {
  const {
    user,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
    signOut,
  } = useAuth();
  const { t } = useTranslation();

  if (loading || profileLoading) {
    return (
      <PageContainer>
        <InfoCard>
          <p className="text-[1rem] text-[#1B4838]">{t.common.loading}</p>
        </InfoCard>
      </PageContainer>
    );
  }

  if (user) {
    if (profileError || !profile) {
      return (
        <PageContainer maxWidth="narrow">
          <InfoCard title={t.common.needHelp}>
            <p className="text-[1rem] text-[#1B4838] mb-4">
              {t.login.errors.profileLoadFailed}
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <BigButton type="button" onClick={() => void refreshProfile()}>
                <RefreshCw aria-hidden="true" />
                <span>{t.common.tryAgain}</span>
              </BigButton>
              <BigButton
                type="button"
                variant="outline"
                onClick={() => void signOut()}
              >
                <LogOut aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </BigButton>
            </div>
          </InfoCard>
        </PageContainer>
      );
    }

    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  return (
    <PageContainer className="py-8 sm:py-12 space-y-14 sm:space-y-16">
      {/* Hero Split matching LandingPage */}
      <section
        aria-labelledby="role-hero-heading"
        className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-10 min-w-0"
      >
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5 min-w-0">
          <div>
            <span className="inline-flex items-center gap-2 rounded-lg border border-[#76B292] bg-[#EAF6EF] px-3 py-1.5 text-[0.9rem] font-medium text-[#17724B]">
              {icon}
              <span>{eyebrow}</span>
            </span>
          </div>

          <h1
            id="role-hero-heading"
            className="font-semibold tracking-tight text-[#0B2E22] break-words"
          >
            {title}
          </h1>

          <p className="text-[1.08rem] font-normal text-[#1B4838] leading-relaxed max-w-2xl break-words">
            {subtitle}
          </p>

          <p className="text-[0.95rem] font-normal text-[#1B4838] leading-relaxed max-w-2xl break-words">
            {note}
          </p>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
            <BigButton asChild variant="default">
              <Link to={primaryTo}>
                {primaryIcon}
                <span>{primaryCta}</span>
              </Link>
            </BigButton>
            <BigButton asChild variant="outline">
              <Link to={secondaryTo}>
                {secondaryIcon}
                <span>{secondaryCta}</span>
              </Link>
            </BigButton>
          </div>
        </div>

        <div className="lg:col-span-6 flex min-w-0">
          <RoleVisualFrame
            src={heroImage}
            alt={heroImageAlt}
            fallbackIcon={icon}
            fallbackLabel={title}
          />
        </div>
      </section>

      {/* Scannable 3-card feature strip */}
      <section aria-labelledby="role-features-heading" className="space-y-6 min-w-0">
        <h2
          id="role-features-heading"
          className="font-semibold text-[#0B2E22] break-words"
        >
          {featuresTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 min-w-0">
          {features.map((feature, idx) => (
            <Card
              key={feature.title}
              className="border border-[#76B292] bg-white flex flex-col"
            >
              <CardContent className="flex-1 flex flex-col gap-4 p-6 sm:p-7 min-w-0">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
                  {featureIcons[idx]}
                </span>
                <div className="space-y-2 min-w-0">
                  <h3 className="text-[1.15rem] font-semibold text-[#0B2E22] break-words">
                    {feature.title}
                  </h3>
                  <p className="text-[0.95rem] font-normal text-[#1B4838] leading-relaxed break-words">
                    {feature.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Clear 3-step How it works section */}
      <section aria-labelledby="role-steps-heading" className="space-y-6 min-w-0">
        <div className="space-y-2 max-w-3xl min-w-0">
          <h2
            id="role-steps-heading"
            className="font-semibold text-[#0B2E22] break-words"
          >
            {howItWorksTitle}
          </h2>
          <p className="text-[1rem] font-normal text-[#1B4838] leading-relaxed break-words">
            {howItWorksSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0">
          {steps.map((step, idx) => (
            <Card
              key={step.number}
              className="border border-[#76B292] bg-white flex flex-col"
            >
              <CardContent className="flex-1 flex flex-col gap-4 p-6 min-w-0">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#17724B] text-[1rem] font-semibold text-white"
                  >
                    {step.number}
                  </span>
                  <h3 className="text-[1.15rem] font-semibold text-[#0B2E22] pt-1 break-words">
                    {step.title}
                  </h3>
                </div>

                <p className="text-[0.95rem] font-normal text-[#1B4838] leading-relaxed break-words">
                  {step.description}
                </p>

                <div className="mt-auto pt-3 border-t border-[#D5EDE0] flex items-start gap-2.5 text-[0.9rem] text-[#0B2E22] leading-relaxed">
                  <Check
                    className="mt-1 size-4 shrink-0 text-[#17724B]"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 break-words">
                    {bullets[idx]}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Bottom callout card (outlined actions so hero remains the single primary green CTA) */}
      <Card className="border border-[#76B292] bg-gradient-to-br from-[#EAF6EF] to-white">
        <CardContent className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 min-w-0">
          <div className="space-y-2 max-w-2xl min-w-0">
            <h2 className="text-[1.35rem] font-semibold text-[#0B2E22] break-words">
              {readyTitle}
            </h2>
            <p className="text-[1rem] text-[#1B4838] leading-relaxed break-words">
              {readyBody}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 shrink-0">
            <BigButton asChild variant="outline">
              <Link to={primaryTo}>
                {primaryIcon}
                <span>{primaryCta}</span>
              </Link>
            </BigButton>
            <BigButton asChild variant="outline">
              <Link to={secondaryTo}>
                <span>{secondaryCta}</span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </BigButton>
          </div>
        </CardContent>
      </Card>

      {/* Demo safety notice */}
      <p className="text-[0.9rem] text-[#1B4838] rounded-xl border border-[#B5DAC6] bg-[#EAF6EF] px-4 py-3 break-words">
        {t.landing.footerDemoNotice}
      </p>
    </PageContainer>
  );
}

export function ForPatientsPage() {
  const { t } = useTranslation();
  const p = t.entryPages.patients;
  return (
    <EntryPageLayout
      eyebrow={p.eyebrow}
      title={p.title}
      subtitle={p.subtitle}
      note={p.note}
      bullets={p.bullets}
      featuresTitle={p.featuresTitle}
      features={p.features}
      featureIcons={[
        <QrCode className="size-6" aria-hidden="true" />,
        <FileText className="size-6" aria-hidden="true" />,
        <ShieldCheck className="size-6" aria-hidden="true" />,
      ]}
      howItWorksTitle={p.howItWorksTitle}
      howItWorksSubtitle={p.howItWorksSubtitle}
      steps={p.steps}
      readyTitle={p.readyTitle}
      readyBody={p.readyBody}
      icon={<UserRound className="size-5 shrink-0" aria-hidden="true" />}
      heroImage={healthCardImg}
      heroImageAlt={t.landing.healthCardHighlight.imageAlt}
      primaryCta={p.primaryCta}
      primaryTo="/register"
      primaryIcon={<CreditCard aria-hidden="true" />}
      secondaryCta={p.secondaryCta}
      secondaryTo="/login?role=patient"
      secondaryIcon={<LogIn aria-hidden="true" />}
    />
  );
}

export function ForDoctorsPage() {
  const { t } = useTranslation();
  const d = t.entryPages.doctors;
  return (
    <EntryPageLayout
      eyebrow={d.eyebrow}
      title={d.title}
      subtitle={d.subtitle}
      note={d.note}
      bullets={d.bullets}
      featuresTitle={d.featuresTitle}
      features={d.features}
      featureIcons={[
        <QrCode className="size-6" aria-hidden="true" />,
        <ShieldCheck className="size-6" aria-hidden="true" />,
        <ClipboardCheck className="size-6" aria-hidden="true" />,
      ]}
      howItWorksTitle={d.howItWorksTitle}
      howItWorksSubtitle={d.howItWorksSubtitle}
      steps={d.steps}
      readyTitle={d.readyTitle}
      readyBody={d.readyBody}
      icon={<Stethoscope className="size-5 shrink-0" aria-hidden="true" />}
      heroImage={stepConsentImg}
      heroImageAlt={t.landing.howItWorksSteps.step3ImageAlt}
      primaryCta={d.primaryCta}
      primaryTo="/login?role=doctor"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryCta={d.secondaryCta}
      secondaryTo="/doctor/apply"
      secondaryIcon={<UserPlus aria-hidden="true" />}
    />
  );
}

export function ForNursesPage() {
  const { t } = useTranslation();
  const n = t.entryPages.nurses;
  return (
    <EntryPageLayout
      eyebrow={n.eyebrow}
      title={n.title}
      subtitle={n.subtitle}
      note={n.note}
      bullets={n.bullets}
      featuresTitle={n.featuresTitle}
      features={n.features}
      featureIcons={[
        <UserCheck className="size-6" aria-hidden="true" />,
        <Activity className="size-6" aria-hidden="true" />,
        <ShieldCheck className="size-6" aria-hidden="true" />,
      ]}
      howItWorksTitle={n.howItWorksTitle}
      howItWorksSubtitle={n.howItWorksSubtitle}
      steps={n.steps}
      readyTitle={n.readyTitle}
      readyBody={n.readyBody}
      icon={<ClipboardPlus className="size-5 shrink-0" aria-hidden="true" />}
      heroImage={stepReportsImg}
      heroImageAlt={t.landing.howItWorksSteps.step2ImageAlt}
      primaryCta={n.primaryCta}
      primaryTo="/login?role=nurse"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryCta={n.secondaryCta}
      secondaryTo="/nurse/apply"
      secondaryIcon={<UserPlus aria-hidden="true" />}
    />
  );
}

export function ForHospitalsPage() {
  const { t } = useTranslation();
  const h = t.entryPages.hospitals;
  return (
    <EntryPageLayout
      eyebrow={h.eyebrow}
      title={h.title}
      subtitle={h.subtitle}
      note={h.note}
      bullets={h.bullets}
      featuresTitle={h.featuresTitle}
      features={h.features}
      featureIcons={[
        <Stethoscope className="size-6" aria-hidden="true" />,
        <Users className="size-6" aria-hidden="true" />,
        <Lock className="size-6" aria-hidden="true" />,
      ]}
      howItWorksTitle={h.howItWorksTitle}
      howItWorksSubtitle={h.howItWorksSubtitle}
      steps={h.steps}
      readyTitle={h.readyTitle}
      readyBody={h.readyBody}
      icon={<Building2 className="size-5 shrink-0" aria-hidden="true" />}
      heroImage={recordsImg}
      heroImageAlt={t.landing.recordsHighlight.imageAlt}
      primaryCta={h.primaryCta}
      primaryTo="/login?role=hospital"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryCta={h.secondaryCta}
      secondaryTo="/hospital/register"
      secondaryIcon={<Building2 aria-hidden="true" />}
    />
  );
}
