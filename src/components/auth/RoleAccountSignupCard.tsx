import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, MailCheck, UserPlus } from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { FormField } from "@/src/components/ui/form-field";
import { InfoCard } from "@/src/components/ui/info-card";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { createSignupSchema, mapRegistrationError } from "@/src/lib/phone";
import { supabase } from "@/src/lib/supabase";

export type StaffSignupRole = "doctor" | "nurse" | "hospital";

interface RoleAccountSignupCardProps {
  role: StaffSignupRole;
  loginHref: string;
  onBack: () => void;
  onSuccess?: () => void;
}

export function RoleAccountSignupCard({
  role,
  loginHref,
  onBack,
  onSuccess,
}: RoleAccountSignupCardProps) {
  const { t, language } = useTranslation();
  const { refreshProfile } = useAuth();

  const copy =
    role === "doctor"
      ? t.authGates.doctorApply
      : role === "nurse"
        ? t.authGates.nurseApply
        : t.authGates.hospitalRegister;

  const [accountName, setAccountName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const regErrorMessages = useMemo(
    () => ({
      emailExists: t.register.errors.accountExists,
      phoneExists: t.register.errors.phoneExists,
      invalidPhone: t.register.errors.invalidPhone,
      duplicateAdult: t.register.errors.duplicateAdult,
      duplicateDependent: t.register.errors.duplicateDependent,
      fallback: t.register.errors.genericSignup,
    }),
    [t]
  );

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const schema = createSignupSchema({
      nameRequired: t.register.errors.nameRequired,
      phoneInvalid: t.register.errors.invalidPhone,
      emailInvalid: t.register.errors.invalidEmail,
      passwordTooShort: t.register.errors.passwordTooShort,
    });

    const parsed = schema.safeParse({
      accountName,
      phone,
      email,
      password,
    });

    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrs[key]) {
          nextErrs[key] = issue.message;
        }
      }
      setFieldErrors(nextErrs);
      setErrorMessage(t.register.errors.fixBeforeContinuing);
      return;
    }

    setFieldErrors({});
    if (!supabase) return;

    const {
      accountName: trimmedName,
      phone: normalizedPhone,
      email: trimmedEmail,
      password: validatedPassword,
    } = parsed.data;

    setSubmitting(true);
    try {
      // Do not pass a privileged role in metadata; DB trigger enforces safe defaults
      // and access is granted only after credential/hospital verification & MFA.
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password: validatedPassword,
        options: {
          data: {
            full_name: trimmedName,
            phone: normalizedPhone,
            language,
          },
        },
      });

      if (error) {
        setErrorMessage(mapRegistrationError(error, "signup", regErrorMessages));
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMessage(t.register.errors.accountExists);
        return;
      }

      if (!data.session) {
        setAwaitingEmailConfirm(true);
        return;
      }

      await refreshProfile();
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  };

  if (awaitingEmailConfirm) {
    return (
      <Card className="border border-[#76B292] text-center">
        <CardContent className="flex flex-col items-center py-10 px-6 sm:px-10 space-y-5">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
            <MailCheck className="size-8" aria-hidden="true" />
          </div>
          <div className="space-y-2 max-w-md">
            <h2 className="text-[1.4rem] font-semibold text-[#0B2E22] break-words">
              {copy.emailConfirmTitle}
            </h2>
            <p className="text-[1rem] text-[#1B4838] leading-relaxed break-words">
              {copy.emailConfirmBody}
            </p>
          </div>
          <BigButton asChild variant="default">
            <Link to={loginHref}>
              <ArrowRight aria-hidden="true" />
              <span>{copy.goToSignIn}</span>
            </Link>
          </BigButton>
        </CardContent>
      </Card>
    );
  }

  return (
    <InfoCard
      title={copy.signupTitle}
      description={copy.signupSubtitle}
      icon={<UserPlus className="size-6 text-[#17724B]" aria-hidden="true" />}
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {errorMessage && (
          <KindError title={t.common.needHelp} description={errorMessage} />
        )}

        <FormField
          id={`role-signup-${role}-name`}
          label={t.register.yourNameLabel}
          required
          error={fieldErrors.accountName}
        >
          <Input
            id={`role-signup-${role}-name`}
            type="text"
            autoComplete="name"
            value={accountName}
            onChange={(e) => {
              setAccountName(e.target.value);
              clearFieldError("accountName");
            }}
            placeholder={t.register.yourNamePlaceholder}
            required
          />
        </FormField>

        <FormField
          id={`role-signup-${role}-phone`}
          label={t.register.phoneLabel}
          required
          hint={t.register.phoneHint}
          error={fieldErrors.phone}
        >
          <Input
            id={`role-signup-${role}-phone`}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
            placeholder={t.register.phonePlaceholder}
            required
          />
        </FormField>

        <FormField
          id={`role-signup-${role}-email`}
          label={t.register.emailLabel}
          required
          error={fieldErrors.email}
        >
          <Input
            id={`role-signup-${role}-email`}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
            placeholder={t.register.emailPlaceholder}
            required
          />
        </FormField>

        <FormField
          id={`role-signup-${role}-password`}
          label={t.register.passwordLabel}
          required
          hint={t.register.passwordHint}
          error={fieldErrors.password}
        >
          <Input
            id={`role-signup-${role}-password`}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
            placeholder={t.register.passwordPlaceholder}
            minLength={8}
            required
          />
        </FormField>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#D5EDE0]">
          <BigButton type="button" variant="outline" onClick={onBack}>
            <ArrowLeft aria-hidden="true" />
            <span>{copy.backToGate}</span>
          </BigButton>

          <BigButton type="submit" variant="default" disabled={submitting}>
            <UserPlus aria-hidden="true" />
            <span>{submitting ? copy.creatingAccount : copy.signupButton}</span>
          </BigButton>
        </div>
      </form>
    </InfoCard>
  );
}
