import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CreditCard, LogIn } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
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
    case "super_admin":
      return "/admin";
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

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.login.title}</h1>
          <p className="text-lg text-[#2A5C4A]">{t.login.subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage(t.login.errors.missingFields);
      return;
    }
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
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.login.title}</h1>
        <p className="text-lg text-[#2A5C4A]">{t.login.subtitle}</p>
      </div>

      {errorMessage && (
        <KindError
          title={t.common.needHelp}
          description={errorMessage}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.login.submitButton}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="login-email">{t.login.emailLabel}</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.login.emailPlaceholder}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">{t.login.passwordLabel}</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.login.passwordPlaceholder}
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full"
            >
              <LogIn aria-hidden="true" />
              <span>
                {submitting ? t.login.signingIn : t.login.submitButton}
              </span>
            </Button>

            <div className="border-t border-[#CFEBDD] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-base text-[#2A5C4A]">
                {t.login.noAccountYet}
              </p>
              <Button asChild variant="secondary">
                <Link to="/register">
                  <CreditCard aria-hidden="true" />
                  <span>{t.login.createCardLink}</span>
                </Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
