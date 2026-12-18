import { Link, Navigate } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  ClipboardPlus,
  CreditCard,
  LogIn,
  LogOut,
  RefreshCw,
  Stethoscope,
  UserPlus,
  UserRound,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { InfoCard } from "@/src/components/ui/info-card";
import { BigButton } from "@/src/components/ui/big-button";
import { useAuth } from "@/src/context/AuthContext";
import { getHomePathForRole } from "@/src/context/RoleContext";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface EntryPageLayoutProps {
  title: string;
  subtitle: string;
  bullets: [string, string, string];
  icon: React.ReactNode;
  primaryCta: string;
  primaryTo: string;
  primaryIcon: React.ReactNode;
  secondaryCta: string;
  secondaryTo: string;
  secondaryIcon: React.ReactNode;
}

function EntryPageLayout({
  title,
  subtitle,
  bullets,
  icon,
  primaryCta,
  primaryTo,
  primaryIcon,
  secondaryCta,
  secondaryTo,
  secondaryIcon,
}: EntryPageLayoutProps) {
  const { user, profile, loading, profileLoading, profileError, refreshProfile, signOut } =
    useAuth();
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
    <PageContainer className="py-8 sm:py-12 space-y-6">
      <div className="flex items-start gap-4 min-w-0">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
          {icon}
        </span>
        <div className="space-y-2 min-w-0 flex-1">
          <h1 className="font-bold text-[#0B2E22] break-words">{title}</h1>
          <p className="text-[1.05rem] text-[#1B4838] break-words">
            {subtitle}
          </p>
        </div>
      </div>

      <InfoCard>
        <ul className="space-y-4">
          {bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-3 text-[1rem] text-[#0B2E22]"
            >
              <CheckCircle2
                className="mt-1 size-6 shrink-0 text-[#17724B]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 break-words leading-relaxed">
                {bullet}
              </span>
            </li>
          ))}
        </ul>
      </InfoCard>

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4 pt-2">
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
    </PageContainer>
  );
}

export function ForPatientsPage() {
  const { t } = useTranslation();
  return (
    <EntryPageLayout
      title={t.entryPages.patients.title}
      subtitle={t.entryPages.patients.subtitle}
      bullets={t.entryPages.patients.bullets}
      icon={<UserRound className="size-7" aria-hidden="true" />}
      primaryCta={t.entryPages.patients.primaryCta}
      primaryTo="/register"
      primaryIcon={<CreditCard aria-hidden="true" />}
      secondaryCta={t.entryPages.patients.secondaryCta}
      secondaryTo="/login?role=patient"
      secondaryIcon={<LogIn aria-hidden="true" />}
    />
  );
}

export function ForDoctorsPage() {
  const { t } = useTranslation();
  return (
    <EntryPageLayout
      title={t.entryPages.doctors.title}
      subtitle={t.entryPages.doctors.subtitle}
      bullets={t.entryPages.doctors.bullets}
      icon={<Stethoscope className="size-7" aria-hidden="true" />}
      primaryCta={t.entryPages.doctors.primaryCta}
      primaryTo="/login?role=doctor"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryCta={t.entryPages.doctors.secondaryCta}
      secondaryTo="/doctor/apply"
      secondaryIcon={<UserPlus aria-hidden="true" />}
    />
  );
}

export function ForNursesPage() {
  const { t } = useTranslation();
  return (
    <EntryPageLayout
      title={t.entryPages.nurses.title}
      subtitle={t.entryPages.nurses.subtitle}
      bullets={t.entryPages.nurses.bullets}
      icon={<ClipboardPlus className="size-7" aria-hidden="true" />}
      primaryCta={t.entryPages.nurses.primaryCta}
      primaryTo="/login?role=nurse"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryCta={t.entryPages.nurses.secondaryCta}
      secondaryTo="/nurse/apply"
      secondaryIcon={<UserPlus aria-hidden="true" />}
    />
  );
}

export function ForHospitalsPage() {
  const { t } = useTranslation();
  return (
    <EntryPageLayout
      title={t.entryPages.hospitals.title}
      subtitle={t.entryPages.hospitals.subtitle}
      bullets={t.entryPages.hospitals.bullets}
      icon={<Building2 className="size-7" aria-hidden="true" />}
      primaryCta={t.entryPages.hospitals.primaryCta}
      primaryTo="/login?role=hospital"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryCta={t.entryPages.hospitals.secondaryCta}
      secondaryTo="/hospital/register"
      secondaryIcon={<Building2 aria-hidden="true" />}
    />
  );
}
