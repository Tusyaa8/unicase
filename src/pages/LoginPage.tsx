import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogIn, LogOut, UserPlus } from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { ProfileRow } from "@/src/types/database";

export function LoginPage() {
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // ?role= is strictly cosmetic helper copy; routing always uses profiles.role, doctors.status, and AAL2 MFA.
  const roleHintParam = searchParams.get("role");
  const roleHintText =
    roleHintParam === "doctor"
      ? t.login.roleHints.doctor
      : roleHintParam === "nurse"
        ? t.login.roleHints.nurse
        : roleHintParam === "hospital"
          ? t.login.roleHints.hospital
          : roleHintParam === "patient"
            ? t.login.roleHints.patient
            : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const resolveDestination = useCallback(
    async (loadedProfile: ProfileRow): Promise<string | null> => {
      switch (loadedProfile.role) {
        case "patient":
        case "guardian": {
          if (!supabase) return null;
          const { data: patientRows, error: patientErr } = await supabase
            .from("patients")
            .select("id")
            .eq("is_active", true)
            .limit(1);

          if (patientErr) {
            return null;
          }
          return patientRows && patientRows.length > 0 ? "/app" : "/register";
        }
        case "doctor":
          // DoctorPortalGuard checks doctors.status and AAL2 MFA before rendering the workspace
          return "/doctor";
        case "nurse":
          // NursePortalGuard checks AAL2 MFA before rendering the workspace
          return "/nurse";
        case "hospital_admin":
        case "super_admin":
          return "/admin";
        default:
          return null;
      }
    },
    []
  );

  // If already signed in with a loaded profile, route directly to their actual portal
  useEffect(() => {
    if (
      !isConfigured ||
      submitting ||
      loading ||
      profileLoading ||
      !user ||
      !profile
    ) {
      return;
    }

    let cancelled = false;
    void resolveDestination(profile).then((dest) => {
      if (cancelled) return;
      if (dest) {
        navigate(dest, { replace: true });
      } else {
        setErrorMessage(t.login.errors.profileLoadFailed);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [
    isConfigured,
    submitting,
    loading,
    profileLoading,
    user,
    profile,
    resolveDestination,
    navigate,
    t.login.errors.profileLoadFailed,
  ]);

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="font-semibold text-[#0B2E22]">{t.login.title}</h1>
          <p className="text-[1rem] text-[#1B4838]">{t.login.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const nextFieldErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      nextFieldErrors.email = t.register.errors.invalidEmail;
    }
    if (!password) {
      nextFieldErrors.password = t.login.errors.missingFields;
    }

    if (nextFieldErrors.email || nextFieldErrors.password) {
      setFieldErrors(nextFieldErrors);
      setErrorMessage(t.login.errors.missingFields);
      return;
    }
    setFieldErrors({});
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (
          error.status === 429 ||
          msg.includes("rate limit") ||
          msg.includes("too many")
        ) {
          setErrorMessage(t.login.errors.rateLimited);
        } else if (msg.includes("email not confirmed")) {
          setErrorMessage(t.login.errors.emailNotConfirmed);
        } else if (msg.includes("invalid login credentials")) {
          setErrorMessage(t.login.errors.invalidCredentials);
        } else {
          setErrorMessage(t.login.errors.generic);
        }
        return;
      }

      if (!data.user?.id) {
        setErrorMessage(t.login.errors.profileLoadFailed);
        return;
      }

      const loadedProfile = await refreshProfile(data.user.id);
      if (!loadedProfile) {
        // Never fall back to patient portal when profile is missing or fails to load
        setErrorMessage(t.login.errors.profileLoadFailed);
        return;
      }

      const destination = await resolveDestination(loadedProfile);
      if (!destination) {
        setErrorMessage(t.login.errors.profileLoadFailed);
        return;
      }

      navigate(destination, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const activeError =
    errorMessage ||
    (user && !loading && !profileLoading && (profileError || !profile)
      ? t.login.errors.profileLoadFailed
      : null);

  return (
    <PageContainer maxWidth="narrow">
      <div className="space-y-2">
        <h1 className="font-semibold text-[#0B2E22]">{t.login.title}</h1>
        <p className="text-[1rem] text-[#1B4838]">{t.login.subtitle}</p>
        {roleHintText && (
          <p className="text-[0.95rem] text-[#1B4838] rounded-xl border border-[#B5DAC6] bg-[#F1F8F4] px-4 py-2.5">
            {roleHintText}
          </p>
        )}
      </div>

      {activeError && (
        <KindError title={t.common.needHelp} description={activeError} />
      )}

      {user && !loading && !profileLoading && (profileError || !profile) && (
        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <BigButton
            type="button"
            variant="outline"
            onClick={() => void refreshProfile(user.id)}
          >
            <LogIn aria-hidden="true" />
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
      )}

      <InfoCard title={t.login.submitButton}>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <FormField
            id="login-email"
            label={t.login.emailLabel}
            required
            error={fieldErrors.email}
          >
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email)
                  setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder={t.login.emailPlaceholder}
              required
            />
          </FormField>

          <FormField
            id="login-password"
            label={t.login.passwordLabel}
            required
            error={fieldErrors.password}
          >
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password)
                  setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              placeholder={t.login.passwordPlaceholder}
              required
            />
          </FormField>

          <BigButton
            type="submit"
            disabled={submitting}
            className="sm:w-full"
          >
            <LogIn aria-hidden="true" />
            <span>
              {submitting ? t.login.signingIn : t.login.submitButton}
            </span>
          </BigButton>

          <div className="border-t-2 border-[#D5EDE0] pt-5 flex flex-col gap-3">
            <p className="text-[1rem] text-[#1B4838]">
              {t.login.noAccountYet}
            </p>
            <BigButton asChild variant="outline" className="sm:w-full">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.login.createCardLink}</span>
              </Link>
            </BigButton>
          </div>
        </form>
      </InfoCard>
    </PageContainer>
  );
}
