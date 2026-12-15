import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  CreditCard,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogIn,
  Pill,
  QrCode,
  Search,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { EmptyState } from "@/src/components/ui/empty-state";
import { InfoCard } from "@/src/components/ui/info-card";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { FormField } from "@/src/components/ui/form-field";
import { PrescriptionManager } from "@/src/components/prescriptions/PrescriptionManager";
import { useActivePatient } from "@/src/hooks/useActivePatient";
import { useTranslation } from "@/src/i18n/LanguageContext";

interface SimpleActionPageProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  primaryLabel: string;
  primaryTo: string;
  primaryIcon: React.ReactNode;
  secondaryLabel?: string;
  secondaryTo?: string;
  secondaryIcon?: React.ReactNode;
}

function SimpleActionPage({
  icon,
  title,
  description,
  primaryLabel,
  primaryTo,
  primaryIcon,
  secondaryLabel,
  secondaryTo,
  secondaryIcon,
}: SimpleActionPageProps) {
  return (
    <PageContainer>
      <EmptyState
        icon={icon}
        title={title}
        description={description}
        action={
          <BigButton asChild variant="default">
            <Link to={primaryTo}>
              {primaryIcon}
              <span>{primaryLabel}</span>
            </Link>
          </BigButton>
        }
        secondaryAction={
          secondaryLabel && secondaryTo ? (
            <BigButton asChild variant="outline">
              <Link to={secondaryTo}>
                {secondaryIcon}
                <span>{secondaryLabel}</span>
              </Link>
            </BigButton>
          ) : undefined
        }
      />
    </PageContainer>
  );
}

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <SimpleActionPage
      icon={<ArrowLeft className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.notFound.title}
      description={t.pages.notFound.body}
      primaryLabel={t.pages.notFound.actionLabel}
      primaryTo="/"
      primaryIcon={<ArrowLeft aria-hidden="true" />}
    />
  );
}

export function HospitalRegisterPage() {
  const { t } = useTranslation();

  return (
    <SimpleActionPage
      icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.hospitalRegister.title}
      description={t.pages.hospitalRegister.body}
      primaryLabel={t.pages.hospitalRegister.primaryCta}
      primaryTo="/login"
      primaryIcon={<LogIn aria-hidden="true" />}
      secondaryLabel={t.pages.hospitalRegister.secondaryCta}
      secondaryTo="/for-hospitals"
      secondaryIcon={<ArrowLeft aria-hidden="true" />}
    />
  );
}

export function PrivacyPage() {
  const { t } = useTranslation();

  return (
    <PageContainer className="py-8 sm:py-12 space-y-6">
      <div className="flex items-start gap-4 min-w-0">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
          <ShieldCheck className="size-7" aria-hidden="true" />
        </span>
        <div className="space-y-2 min-w-0 flex-1">
          <h1 className="font-bold text-[#0B2E22] break-words">
            {t.pages.privacy.title}
          </h1>
          <p className="text-[1.05rem] text-[#1B4838] break-words">
            {t.pages.privacy.subtitle}
          </p>
        </div>
      </div>

      <InfoCard>
        <ul className="space-y-4">
          {t.pages.privacy.points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 text-[1rem] text-[#0B2E22]"
            >
              <CheckCircle2
                className="mt-1 size-6 shrink-0 text-[#17724B]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 break-words leading-relaxed">
                {point}
              </span>
            </li>
          ))}
        </ul>
      </InfoCard>

      <div>
        <BigButton asChild variant="default">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            <span>{t.pages.privacy.actionLabel}</span>
          </Link>
        </BigButton>
      </div>
    </PageContainer>
  );
}

export function PublicHelpPage() {
  const { t } = useTranslation();

  return (
    <PageContainer className="py-8 sm:py-12 space-y-6">
      <div className="flex items-start gap-4 min-w-0">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
          <HelpCircle className="size-7" aria-hidden="true" />
        </span>
        <div className="space-y-2 min-w-0 flex-1">
          <h1 className="font-bold text-[#0B2E22] break-words">
            {t.pages.publicHelp.title}
          </h1>
          <p className="text-[1.05rem] text-[#1B4838] break-words">
            {t.pages.publicHelp.subtitle}
          </p>
        </div>
      </div>

      <InfoCard>
        <ul className="space-y-4">
          {t.pages.publicHelp.points.map((point) => (
            <li
              key={point}
              className="flex items-start gap-3 text-[1rem] text-[#0B2E22]"
            >
              <CheckCircle2
                className="mt-1 size-6 shrink-0 text-[#17724B]"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 break-words leading-relaxed">
                {point}
              </span>
            </li>
          ))}
        </ul>
      </InfoCard>

      <div className="flex flex-col sm:flex-row flex-wrap gap-3.5">
        <BigButton asChild variant="default">
          <Link to="/">
            <ArrowLeft aria-hidden="true" />
            <span>{t.pages.publicHelp.primaryCta}</span>
          </Link>
        </BigButton>
        <BigButton asChild variant="outline">
          <Link to="/scan">
            <QrCode aria-hidden="true" />
            <span>{t.pages.publicHelp.secondaryCta}</span>
          </Link>
        </BigButton>
      </div>
    </PageContainer>
  );
}

export function PatientMedicinesPage() {
  const { t } = useTranslation();
  const {
    isConfigured,
    user,
    authLoading,
    loading: loadingPatients,
    patients,
    activePatient,
    setSelectedPatientId,
  } = useActivePatient();

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="font-bold text-[#0B2E22]">{t.pages.medicines.title}</h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingPatients) {
    return (
      <PageContainer maxWidth="narrow">
        <InfoCard>
          <p className="text-[1rem] text-[#1B4838]">{t.common.loading}</p>
        </InfoCard>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Pill className="size-8 text-[#17724B]" aria-hidden="true" />}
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

  if (!activePatient) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<CreditCard className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.pages.medicines.noCardTitle}
          description={t.pages.medicines.noCardBody}
          action={
            <BigButton asChild variant="default">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.pages.medicines.createCardAction}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 min-w-0">
        <div className="space-y-2 min-w-0">
          <h1 className="font-bold text-[#0B2E22]">{t.pages.medicines.title}</h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {t.pages.medicines.subtitle}
          </p>
        </div>

        <BigButton asChild variant="outline">
          <Link to="/app/records">
            <FileText aria-hidden="true" />
            <span>{t.pages.medicines.viewRecordsAction}</span>
          </Link>
        </BigButton>
      </div>

      {patients.length > 1 && (
        <FormField
          id="medicines-patient-select"
          label={t.healthCard.selectCardLabel}
        >
          <select
            id="medicines-patient-select"
            value={activePatient.id}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="flex min-h-[56px] w-full sm:w-auto min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] font-bold text-[#0B2E22]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.universal_id})
              </option>
            ))}
          </select>
        </FormField>
      )}

      <PrescriptionManager
        patientId={activePatient.id}
        patientName={activePatient.full_name}
        mode="patient"
      />
    </PageContainer>
  );
}

export function DoctorPatientsPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<Users className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.doctorPatients.title}
      description={t.pages.doctorPatients.body}
      primaryLabel={t.pages.doctorPatients.primaryCta}
      primaryTo="/doctor"
      primaryIcon={<Search aria-hidden="true" />}
      secondaryLabel={t.pages.doctorPatients.secondaryCta}
      secondaryTo="/scan"
      secondaryIcon={<QrCode aria-hidden="true" />}
    />
  );
}

export function DoctorPrescribePage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<Pill className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.doctorPrescribe.title}
      description={t.pages.doctorPrescribe.body}
      primaryLabel={t.pages.doctorPrescribe.primaryCta}
      primaryTo="/doctor"
      primaryIcon={<Search aria-hidden="true" />}
      secondaryLabel={t.pages.doctorPrescribe.secondaryCta}
      secondaryTo="/doctor/transfers"
      secondaryIcon={<ArrowRightLeft aria-hidden="true" />}
    />
  );
}

export function DoctorHospitalsPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.doctorHospitals.title}
      description={t.pages.doctorHospitals.body}
      primaryLabel={t.pages.doctorHospitals.primaryCta}
      primaryTo="/doctor"
      primaryIcon={<Search aria-hidden="true" />}
      secondaryLabel={t.pages.doctorHospitals.secondaryCta}
      secondaryTo="/doctor/apply"
      secondaryIcon={<UserPlus aria-hidden="true" />}
    />
  );
}

export function NurseIntakePage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<ClipboardList className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.nurseIntake.title}
      description={t.pages.nurseIntake.body}
      primaryLabel={t.pages.nurseIntake.primaryCta}
      primaryTo="/nurse"
      primaryIcon={<Users aria-hidden="true" />}
      secondaryLabel={t.pages.nurseIntake.secondaryCta}
      secondaryTo="/scan"
      secondaryIcon={<QrCode aria-hidden="true" />}
    />
  );
}

export function AdminDoctorRequestsPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<UserCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.adminDoctorRequests.title}
      description={t.pages.adminDoctorRequests.body}
      primaryLabel={t.pages.adminDoctorRequests.primaryCta}
      primaryTo="/admin"
      primaryIcon={<LayoutDashboard aria-hidden="true" />}
    />
  );
}

export function AdminOurDoctorsPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.adminOurDoctors.title}
      description={t.pages.adminOurDoctors.body}
      primaryLabel={t.pages.adminOurDoctors.primaryCta}
      primaryTo="/admin"
      primaryIcon={<LayoutDashboard aria-hidden="true" />}
    />
  );
}

export function AdminNursesPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<ClipboardPlus className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.adminNurses.title}
      description={t.pages.adminNurses.body}
      primaryLabel={t.pages.adminNurses.primaryCta}
      primaryTo="/admin"
      primaryIcon={<LayoutDashboard aria-hidden="true" />}
    />
  );
}

export function AdminHospitalDetailsPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.adminHospital.title}
      description={t.pages.adminHospital.body}
      primaryLabel={t.pages.adminHospital.primaryCta}
      primaryTo="/admin"
      primaryIcon={<LayoutDashboard aria-hidden="true" />}
    />
  );
}

export function SuperAdminHospitalsPage() {
  const { t } = useTranslation();
  return (
    <SimpleActionPage
      icon={<ClipboardCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
      title={t.pages.superAdminHospitals.title}
      description={t.pages.superAdminHospitals.body}
      primaryLabel={t.pages.superAdminHospitals.primaryCta}
      primaryTo="/admin/doctors"
      primaryIcon={<ShieldCheck aria-hidden="true" />}
    />
  );
}
