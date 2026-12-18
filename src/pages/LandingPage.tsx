import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Check,
  ClipboardPlus,
  CreditCard,
  FilePlus2,
  FileText,
  LogIn,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import heroCareImg from "@/src/assets/images/unicase_care_hero_1797254143889.jpg";
import healthCardImg from "@/src/assets/images/feature_health_card_1797351442845.jpg";
import recordsImg from "@/src/assets/images/feature_your_records_1797351443503.jpg";
import stepCardImg from "@/src/assets/images/how_step_family_card_1797351443966.jpg";
import stepReportsImg from "@/src/assets/images/how_step_upload_reports_1797351443508.jpg";
import stepConsentImg from "@/src/assets/images/how_step_consent_share_1797351443554.jpg";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { useAuth } from "@/src/context/AuthContext";
import { getHomePathForRole } from "@/src/context/RoleContext";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface VisualFrameProps {
  src: string;
  alt: string;
  fallbackIcon: React.ReactNode;
  fallbackLabel: string;
  className?: string;
  imgClassName?: string;
}

function VisualFrame({
  src,
  alt,
  fallbackIcon,
  fallbackLabel,
  className = "",
  imgClassName = "",
}: VisualFrameProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#EAF6EF] to-[#D5EDE0] p-6 text-center text-[#0B2E22] ${className}`}
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-[#17724B]">
          {fallbackIcon}
        </span>
        <p className="text-[0.95rem] font-medium text-[#1B4838] break-words">
          {fallbackLabel}
        </p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#EAF6EF] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`block w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  const { user, profile, loading, profileLoading, profileError } = useAuth();
  const signedInReady = Boolean(
    user && !loading && !profileLoading && !profileError && profile?.role
  );
  const signedInHomePath = signedInReady
    ? getHomePathForRole(profile?.role)
    : null;

  const highlights = [
    {
      id: "health-card",
      title: t.landing.healthCardHighlight.title,
      description: t.landing.healthCardHighlight.description,
      points: t.landing.healthCardHighlight.points,
      image: healthCardImg,
      imageAlt: t.landing.healthCardHighlight.imageAlt,
      icon: <CreditCard className="size-6 text-[#17724B]" aria-hidden="true" />,
    },
    {
      id: "your-records",
      title: t.landing.recordsHighlight.title,
      description: t.landing.recordsHighlight.description,
      points: t.landing.recordsHighlight.points,
      image: recordsImg,
      imageAlt: t.landing.recordsHighlight.imageAlt,
      icon: <FileText className="size-6 text-[#17724B]" aria-hidden="true" />,
    },
  ];

  const roleCards = [
    {
      id: "patient",
      to: signedInHomePath ?? (user ? "/login" : "/for-patients"),
      title: t.landing.roleCards.patientTitle,
      description: t.landing.roleCards.patientDesc,
      cta: t.landing.roleCards.patientCta,
      icon: (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
          <UserRound className="size-6" aria-hidden="true" />
        </span>
      ),
    },
    {
      id: "doctor",
      to: signedInHomePath ?? (user ? "/login" : "/for-doctors"),
      title: t.landing.roleCards.doctorTitle,
      description: t.landing.roleCards.doctorDesc,
      cta: t.landing.roleCards.doctorCta,
      icon: (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
          <Stethoscope className="size-6" aria-hidden="true" />
        </span>
      ),
    },
    {
      id: "nurse",
      to: signedInHomePath ?? (user ? "/login" : "/for-nurses"),
      title: t.landing.roleCards.nurseTitle,
      description: t.landing.roleCards.nurseDesc,
      cta: t.landing.roleCards.nurseCta,
      icon: (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
          <ClipboardPlus className="size-6" aria-hidden="true" />
        </span>
      ),
    },
    {
      id: "hospital",
      to: signedInHomePath ?? (user ? "/login" : "/for-hospitals"),
      title: t.landing.roleCards.hospitalTitle,
      description: t.landing.roleCards.hospitalDesc,
      cta: t.landing.roleCards.hospitalCta,
      icon: (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
          <Building2 className="size-6" aria-hidden="true" />
        </span>
      ),
    },
  ];

  const howItWorksSteps = [
    {
      number: t.landing.howItWorksSteps.step1Number,
      title: t.landing.howItWorksSteps.step1Title,
      description: t.landing.howItWorksSteps.step1Description,
      points: t.landing.howItWorksSteps.step1Points,
      image: stepCardImg,
      imageAlt: t.landing.howItWorksSteps.step1ImageAlt,
      icon: <CreditCard className="size-6 text-[#17724B]" aria-hidden="true" />,
    },
    {
      number: t.landing.howItWorksSteps.step2Number,
      title: t.landing.howItWorksSteps.step2Title,
      description: t.landing.howItWorksSteps.step2Description,
      points: t.landing.howItWorksSteps.step2Points,
      image: stepReportsImg,
      imageAlt: t.landing.howItWorksSteps.step2ImageAlt,
      icon: <FilePlus2 className="size-6 text-[#17724B]" aria-hidden="true" />,
    },
    {
      number: t.landing.howItWorksSteps.step3Number,
      title: t.landing.howItWorksSteps.step3Title,
      description: t.landing.howItWorksSteps.step3Description,
      points: t.landing.howItWorksSteps.step3Points,
      image: stepConsentImg,
      imageAlt: t.landing.howItWorksSteps.step3ImageAlt,
      icon: <ShieldCheck className="size-6 text-[#17724B]" aria-hidden="true" />,
    },
  ];

  return (
    <PageContainer className="py-8 sm:py-12 space-y-14 sm:space-y-20">
      {/* Hero Split */}
      <section
        aria-labelledby="hero-heading"
        className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-10 min-w-0"
      >
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5 min-w-0">
          <h1
            id="hero-heading"
            className="font-semibold tracking-tight text-[#0B2E22] break-words"
          >
            {t.landing.heroTitle}
          </h1>
          <p className="text-[1.08rem] font-normal text-[#1B4838] leading-relaxed max-w-2xl break-words">
            {t.landing.heroSubtitle}
          </p>
          <p className="text-[0.95rem] font-normal text-[#1B4838] leading-relaxed max-w-2xl break-words">
            {t.landing.heroGenerationalNote}
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
            {signedInHomePath ? (
              <BigButton asChild variant="default">
                <Link to={signedInHomePath}>
                  <ArrowRight aria-hidden="true" />
                  <span>{t.landing.openWorkspaceCta}</span>
                </Link>
              </BigButton>
            ) : user ? (
              <BigButton asChild variant="default">
                <Link to="/login">
                  <LogIn aria-hidden="true" />
                  <span>{loading || profileLoading ? t.common.loading : t.landing.heroSecondaryCta}</span>
                </Link>
              </BigButton>
            ) : (
              <>
                <BigButton asChild variant="default">
                  <Link to="/register">
                    <CreditCard aria-hidden="true" />
                    <span>{t.landing.heroPrimaryCta}</span>
                  </Link>
                </BigButton>
                <BigButton asChild variant="outline">
                  <Link to="/login">
                    <LogIn aria-hidden="true" />
                    <span>{t.landing.heroSecondaryCta}</span>
                  </Link>
                </BigButton>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 flex min-w-0">
          <VisualFrame
            src={heroCareImg}
            alt={t.landing.heroImageAlt}
            fallbackIcon={<CreditCard className="size-8" aria-hidden="true" />}
            fallbackLabel={t.landing.heroTitle}
            className="w-full rounded-2xl border border-[#76B292] aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[340px]"
          />
        </div>
      </section>

      {/* Your Health Card & Your Records with pictures, short paragraph & points */}
      <section
        aria-labelledby="highlights-heading"
        className="space-y-6 min-w-0"
      >
        <h2
          id="highlights-heading"
          className="font-semibold text-[#0B2E22] break-words"
        >
          {t.landing.highlightsTitle}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
          {highlights.map((item) => (
            <Card
              key={item.id}
              className="overflow-hidden border border-[#76B292] flex flex-col justify-between"
            >
              <VisualFrame
                src={item.image}
                alt={item.imageAlt}
                fallbackIcon={item.icon}
                fallbackLabel={item.title}
                className="w-full aspect-[4/3] border-b border-[#D5EDE0]"
              />
              <CardContent className="flex-1 flex flex-col justify-between gap-4 p-6 sm:p-7">
                <div className="space-y-3 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0]">
                      {item.icon}
                    </span>
                    <h3 className="text-[1.25rem] font-semibold text-[#0B2E22] break-words">
                      {item.title}
                    </h3>
                  </div>

                  <p className="text-[1rem] font-normal text-[#1B4838] leading-relaxed break-words">
                    {item.description}
                  </p>

                  <ul className="space-y-2.5 pt-1">
                    {item.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-[0.95rem] font-normal text-[#0B2E22] leading-relaxed"
                      >
                        <Check
                          className="mt-1 size-5 shrink-0 text-[#17724B]"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 flex-1 break-words">
                          {point}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Four Role Cards: 1 column on phones, 2x2 on desktop */}
      <section aria-labelledby="roles-heading" className="space-y-6 min-w-0">
        <h2
          id="roles-heading"
          className="font-semibold text-[#0B2E22] break-words"
        >
          {t.landing.rolesSectionTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-w-0">
          {roleCards.map((card) => (
            <Card
              key={card.id}
              className="border border-[#76B292] flex flex-col justify-between"
            >
              <CardContent className="flex-1 flex flex-col justify-between gap-5 p-6 sm:p-7 min-w-0">
                <div className="space-y-3 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    {card.icon}
                    <h3 className="text-[1.2rem] font-semibold text-[#0B2E22] break-words">
                      {card.title}
                    </h3>
                  </div>
                  <p className="text-[1rem] font-normal text-[#1B4838] leading-relaxed break-words">
                    {card.description}
                  </p>
                </div>

                <div>
                  <BigButton asChild variant="outline" className="w-full">
                    <Link to={card.to}>
                      <span>{card.cta}</span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </BigButton>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works: 3 picture-led step cards with concise points */}
      <section
        aria-labelledby="how-it-works-heading"
        className="space-y-6 min-w-0"
      >
        <div className="space-y-2 max-w-3xl min-w-0">
          <h2
            id="how-it-works-heading"
            className="font-semibold text-[#0B2E22] break-words"
          >
            {t.landing.howItWorksTitle}
          </h2>
          <p className="text-[1rem] font-normal text-[#1B4838] leading-relaxed break-words">
            {t.landing.howItWorksSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0">
          {howItWorksSteps.map((step) => (
            <Card
              key={step.number}
              className="overflow-hidden border border-[#76B292] flex flex-col"
            >
              <VisualFrame
                src={step.image}
                alt={step.imageAlt}
                fallbackIcon={step.icon}
                fallbackLabel={step.title}
                className="w-full aspect-[4/3] border-b border-[#D5EDE0]"
              />
              <CardContent className="flex-1 flex flex-col gap-4 p-6 min-w-0">
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#17724B] text-[1rem] font-semibold text-white"
                  >
                    {step.number}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-[1.15rem] font-semibold text-[#0B2E22] break-words">
                      {step.title}
                    </h3>
                  </div>
                </div>

                <p className="text-[0.95rem] font-normal text-[#1B4838] leading-relaxed break-words">
                  {step.description}
                </p>

                <ul className="space-y-2 pt-1">
                  {step.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[0.92rem] font-normal text-[#0B2E22] leading-relaxed"
                    >
                      <Check
                        className="mt-1 size-4 shrink-0 text-[#17724B]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 break-words">
                        {point}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
