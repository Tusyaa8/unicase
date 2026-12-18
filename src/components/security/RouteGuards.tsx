import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Building2,
  ClipboardPlus,
  FilePlus2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { MfaGate } from "@/src/components/security/MfaGate";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { PageContainer } from "@/src/components/ui/page-container";
import { useAuth } from "@/src/context/AuthContext";
import { getHomePathForRole } from "@/src/context/RoleContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { DoctorStatus, UserRole } from "@/src/types/database";

function GuardLoadingScreen() {
  const { t } = useTranslation();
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

function GuardProfileErrorScreen({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const { signOut } = useAuth();
  return (
    <PageContainer maxWidth="narrow">
      <KindError
        title={t.common.needHelp}
        description={t.login.errors.profileLoadFailed}
      />
      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <BigButton type="button" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          <span>{t.common.tryAgain}</span>
        </BigButton>
        <BigButton type="button" variant="outline" onClick={() => void signOut()}>
          <LogOut aria-hidden="true" />
          <span>{t.nav.signOut}</span>
        </BigButton>
      </div>
    </PageContainer>
  );
}

/**
 * Wraps /app and /app/*.
 * Requires a signed-in patient or guardian profile.
 * Never defaults to patient while loading, on error, or when no profile exists.
 */
export function PatientPortalGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const {
    isConfigured,
    user,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
  } = useAuth();

  if (!isConfigured) return <>{children}</>;
  if (loading || profileLoading) return <GuardLoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (profileError || !profile) {
    return <GuardProfileErrorScreen onRetry={() => void refreshProfile()} />;
  }

  if (profile.role !== "patient" && profile.role !== "guardian") {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  return <>{children}</>;
}

/**
 * Wraps /register.
 * Allows guests and patient/guardian users (e.g. completing card or adding family card).
 * Redirects signed-in staff/admin roles away to their own portal.
 */
export function GuestOrPatientGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const {
    isConfigured,
    user,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
  } = useAuth();

  if (!isConfigured) return <>{children}</>;
  if (loading || profileLoading) return <GuardLoadingScreen />;
  if (!user) return <>{children}</>;
  if (profileError || !profile) {
    return <GuardProfileErrorScreen onRetry={() => void refreshProfile()} />;
  }

  if (profile.role !== "patient" && profile.role !== "guardian") {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  return <>{children}</>;
}

interface DoctorStatusRow {
  id: string;
  display_name: string;
  registration_no: string;
  status: DoctorStatus;
  rejection_reason: string | null;
}

/**
 * Wraps /doctor and /doctor/* (excluding /doctor/apply).
 * Requires role = "doctor", checks doctors.status for verification holding screens,
 * and enforces TOTP AAL2 via MfaGate for verified doctors.
 */
export function DoctorPortalGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const {
    isConfigured,
    user,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
    signOut,
  } = useAuth();

  const [doctorChecking, setDoctorChecking] = useState(false);
  const [doctorError, setDoctorError] = useState<string | null>(null);
  const [doctorRow, setDoctorRow] = useState<DoctorStatusRow | null>(null);
  const [doctorCheckedFor, setDoctorCheckedFor] = useState<string | null>(null);

  const userId = user?.id ?? null;
  const isDoctor = Boolean(userId && profile?.role === "doctor");

  const loadDoctorStatus = useCallback(async () => {
    if (!supabase || !userId || !isDoctor) return;
    setDoctorChecking(true);
    setDoctorError(null);
    try {
      const { data, error } = await supabase
        .from("doctors")
        .select("id, display_name, registration_no, status, rejection_reason")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        setDoctorRow(null);
        setDoctorError(error.message || "doctor_lookup_failed");
        return;
      }

      setDoctorRow((data as DoctorStatusRow | null) ?? null);
      setDoctorCheckedFor(userId);
    } finally {
      setDoctorChecking(false);
    }
  }, [userId, isDoctor]);

  useEffect(() => {
    if (!isConfigured || !isDoctor || !userId) {
      setDoctorRow(null);
      setDoctorError(null);
      setDoctorCheckedFor(null);
      return;
    }
    void loadDoctorStatus();
  }, [isConfigured, isDoctor, userId, loadDoctorStatus]);

  if (!isConfigured) return <>{children}</>;
  if (loading || profileLoading) return <GuardLoadingScreen />;
  if (!user || !userId) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=doctor">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/doctor/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.doctor.applyActionLink}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }
  if (profileError || !profile) {
    return <GuardProfileErrorScreen onRetry={() => void refreshProfile()} />;
  }

  if (profile.role !== "doctor") {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  if (doctorChecking || (!doctorError && doctorCheckedFor !== userId)) {
    return <GuardLoadingScreen />;
  }

  if (doctorError) {
    return (
      <PageContainer maxWidth="narrow">
        <KindError
          title={t.common.needHelp}
          description={t.login.errors.profileLoadFailed}
        />
        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <BigButton type="button" onClick={() => void loadDoctorStatus()}>
            <RefreshCw aria-hidden="true" />
            <span>{t.common.tryAgain}</span>
          </BigButton>
          <BigButton type="button" variant="outline" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </BigButton>
        </div>
      </PageContainer>
    );
  }

  if (!doctorRow) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.doctor.notDoctorTitle}
          description={t.doctor.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/doctor/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.doctor.applyActionLink}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton type="button" variant="outline" onClick={() => void signOut()}>
              <LogOut aria-hidden="true" />
              <span>{t.nav.signOut}</span>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (doctorRow.status === "pending") {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-semibold text-[#0B2E22]">
            {t.doctor.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {doctorRow.display_name} · {doctorRow.registration_no}
          </p>
        </div>
        <WaitingStatus message={t.doctor.pendingBody} />
        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <BigButton type="button" variant="outline" onClick={() => void loadDoctorStatus()}>
            <RefreshCw aria-hidden="true" />
            <span>{t.common.tryAgain}</span>
          </BigButton>
          <BigButton type="button" variant="outline" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </BigButton>
        </div>
      </PageContainer>
    );
  }

  if (doctorRow.status === "suspended") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-semibold text-[#0B2E22]">
          {t.doctor.title}
        </h1>
        <AllergyWarning
          message={`${t.doctor.suspendedTitle} — ${t.doctor.suspendedBody}`}
        />
        <BigButton type="button" variant="outline" onClick={() => void signOut()}>
          <LogOut aria-hidden="true" />
          <span>{t.nav.signOut}</span>
        </BigButton>
      </PageContainer>
    );
  }

  if (doctorRow.status === "rejected") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-semibold text-[#0B2E22]">
          {t.doctor.title}
        </h1>
        <AllergyWarning
          message={`${t.doctor.rejectedTitle}${
            doctorRow.rejection_reason
              ? ` — ${t.doctor.rejectedReasonLabel}: ${doctorRow.rejection_reason}`
              : ""
          }`}
        />
        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <BigButton asChild>
            <Link to="/doctor/apply">
              <FilePlus2 aria-hidden="true" />
              <span>{t.doctor.applyActionLink}</span>
            </Link>
          </BigButton>
          <BigButton type="button" variant="outline" onClick={() => void signOut()}>
            <LogOut aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </BigButton>
        </div>
      </PageContainer>
    );
  }

  return <MfaGate>{children}</MfaGate>;
}

/**
 * Wraps /nurse and /nurse/* (excluding /nurse/apply).
 * Requires role = "nurse" and enforces TOTP AAL2 via MfaGate.
 */
export function NursePortalGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const {
    isConfigured,
    user,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
  } = useAuth();

  if (!isConfigured) return <>{children}</>;
  if (loading || profileLoading) return <GuardLoadingScreen />;
  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<ClipboardPlus className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.nurse.notNurseTitle}
          description={t.nurse.notNurseBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=nurse">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/nurse/apply">
                <FilePlus2 aria-hidden="true" />
                <span>{t.nurse.applyActionLink}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }
  if (profileError || !profile) {
    return <GuardProfileErrorScreen onRetry={() => void refreshProfile()} />;
  }

  if (profile.role !== "nurse") {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  return <MfaGate>{children}</MfaGate>;
}

/**
 * Wraps /admin, /admin/*, and /hospital/* (excluding /hospital/register).
 * Requires an allowed admin role and enforces TOTP AAL2 via MfaGate.
 */
export function AdminPortalGuard({
  children,
  allowedRoles = ["hospital_admin", "super_admin"],
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { t } = useTranslation();
  const {
    isConfigured,
    user,
    profile,
    loading,
    profileLoading,
    profileError,
    refreshProfile,
  } = useAuth();

  if (!isConfigured) return <>{children}</>;
  if (loading || profileLoading) return <GuardLoadingScreen />;
  if (!user) {
    const isHospitalOnly =
      allowedRoles.length === 1 && allowedRoles[0] === "hospital_admin";
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={
            isHospitalOnly ? (
              <Building2 className="size-8 text-[#17724B]" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-8 text-[#17724B]" aria-hidden="true" />
            )
          }
          title={
            isHospitalOnly
              ? t.pages.hospitalPortal.notAdminTitle
              : t.admin.notAdminTitle
          }
          description={
            isHospitalOnly
              ? t.pages.hospitalPortal.notAdminBody
              : t.admin.notAdminBody
          }
          action={
            <BigButton asChild>
              <Link to="/login?role=hospital">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            isHospitalOnly ? (
              <BigButton asChild variant="outline">
                <Link to="/hospital/register">
                  <Building2 aria-hidden="true" />
                  <span>{t.entryPages.hospitals.secondaryCta}</span>
                </Link>
              </BigButton>
            ) : undefined
          }
        />
      </PageContainer>
    );
  }
  if (profileError || !profile) {
    return <GuardProfileErrorScreen onRetry={() => void refreshProfile()} />;
  }

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={getHomePathForRole(profile.role)} replace />;
  }

  return <MfaGate>{children}</MfaGate>;
}
