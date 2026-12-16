import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CreditCard, LogIn } from "lucide-react";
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
import type { UserRole } from "@/src/types/database";

function routeForRole(role?: UserRole): string {
  switch (role) {
    case "doctor":
      return "/doctor";
    case "nurse":
      return "/nurse";
    case "hospital_admin":
      return "/hospital";
    case "super_admin":
      return "/admin/doctors";
    default:
      return "/app";
  }
}

export function LoginPage() {
  const { t } = useTranslation();
  const { isConfigured, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="font-bold text-[#0B2E22]">{t.login.title}</h1>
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

      let targetRole: UserRole | undefined;
      if (data.user?.id) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", data.user.id)
          .maybeSingle();
        targetRole = prof?.role as UserRole | undefined;
        await refreshProfile();
      }

      navigate(routeForRole(targetRole));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer maxWidth="narrow">
      <div className="space-y-2">
        <h1 className="font-bold text-[#0B2E22]">{t.login.title}</h1>
        <p className="text-[1rem] text-[#1B4838]">{t.login.subtitle}</p>
      </div>

      {errorMessage && (
        <KindError title={t.common.needHelp} description={errorMessage} />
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
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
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
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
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
                <CreditCard aria-hidden="true" />
                <span>{t.login.createCardLink}</span>
              </Link>
            </BigButton>
          </div>
        </form>
      </InfoCard>
    </PageContainer>
  );
}
