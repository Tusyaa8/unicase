import { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";

interface MfaGateProps {
  children: React.ReactNode;
}

interface EnrolledFactorState {
  id: string;
  qrCode?: string;
  secret?: string;
  uri?: string;
}

export function MfaGate({ children }: MfaGateProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [checking, setChecking] = useState(true);
  const [aal2Ready, setAal2Ready] = useState(false);
  const [needsEnrollment, setNeedsEnrollment] = useState(false);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [enrollInfo, setEnrollInfo] = useState<EnrolledFactorState | null>(null);

  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checkMfaStatus = useCallback(async () => {
    if (!supabase || !user) return;
    setChecking(true);
    setErrorMsg(null);
    try {
      const [aalRes, factorsRes] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);

      if (aalRes.error || factorsRes.error) {
        setErrorMsg(t.mfa.loadError);
        return;
      }

      if (aalRes.data?.currentLevel === "aal2") {
        setAal2Ready(true);
        return;
      }

      const verifiedTotp = factorsRes.data?.totp?.find(
        (f) => f.status === "verified"
      );

      if (verifiedTotp) {
        setNeedsEnrollment(false);
        setFactorId(verifiedTotp.id);
        setEnrollInfo(null);
        setAal2Ready(false);
        return;
      }

      const unverified = factorsRes.data?.all?.filter(
        (f) => f.factor_type === "totp" && f.status !== "verified"
      );
      if (unverified && unverified.length > 0) {
        for (const oldFactor of unverified) {
          await supabase.auth.mfa.unenroll({ factorId: oldFactor.id });
        }
      }

      const { data: enrolled, error: enrollErr } =
        await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "UniCase Authenticator",
        });

      if (enrollErr || !enrolled) {
        setErrorMsg(t.mfa.loadError);
        return;
      }

      setNeedsEnrollment(true);
      setFactorId(enrolled.id);
      setEnrollInfo({
        id: enrolled.id,
        qrCode: enrolled.totp?.qr_code,
        secret: enrolled.totp?.secret,
        uri: enrolled.totp?.uri,
      });
      setAal2Ready(false);
    } finally {
      setChecking(false);
    }
  }, [user, t.mfa.loadError]);

  useEffect(() => {
    if (user) {
      void checkMfaStatus();
    }
  }, [user, checkMfaStatus]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !factorId) return;
    const cleaned = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setErrorMsg(t.mfa.invalidCode);
      return;
    }

    setVerifying(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: cleaned,
      });

      if (error) {
        await supabase.from("audit_logs").insert({
          user_id: user.id,
          action: "mfa_verify_failed",
          details: { factor_id: factorId },
        });
        setErrorMsg(t.mfa.invalidCode);
        return;
      }

      await supabase.auth.refreshSession();
      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: needsEnrollment ? "mfa_enrolled_and_verified" : "mfa_verified",
        details: { factor_id: factorId },
      });
      setAal2Ready(true);
    } finally {
      setVerifying(false);
    }
  };

  if (checking) {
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

  if (aal2Ready) {
    return <>{children}</>;
  }

  return (
    <PageContainer maxWidth="narrow">
      <div className="space-y-2 min-w-0">
        <div className="inline-flex items-center gap-2 rounded-xl bg-[#D5EDE0] px-3.5 py-2 text-[0.9rem] font-bold text-[#0B2E22]">
          <ShieldCheck className="size-4 text-[#17724B] shrink-0" aria-hidden="true" />
          <span>AAL2</span>
        </div>
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {needsEnrollment ? t.mfa.setupTitle : t.mfa.challengeTitle}
        </h1>
        <p className="text-[1rem] text-[#1B4838] break-words">
          {needsEnrollment ? t.mfa.setupSubtitle : t.mfa.challengeSubtitle}
        </p>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <InfoCard
        title={needsEnrollment ? t.mfa.setupTitle : t.mfa.challengeTitle}
        icon={<KeyRound className="size-6 text-[#17724B]" aria-hidden="true" />}
      >
        <div className="space-y-6">
          {needsEnrollment && enrollInfo && (
            <div className="space-y-4">
              <p className="text-[1rem] text-[#0B2E22] break-words">
                {t.mfa.step1Qr}
              </p>
              <div className="flex justify-center rounded-2xl border-2 border-[#75B293] bg-white p-5">
                {enrollInfo.uri ? (
                  <QRCodeSVG
                    value={enrollInfo.uri}
                    size={200}
                    level="M"
                    fgColor="#0B2E22"
                    bgColor="#FFFFFF"
                    className="max-w-full h-auto"
                  />
                ) : enrollInfo.qrCode ? (
                  <img
                    src={enrollInfo.qrCode}
                    alt={t.mfa.setupTitle}
                    className="size-48 max-w-full"
                  />
                ) : null}
              </div>

              {enrollInfo.secret && (
                <div className="rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-4 space-y-1">
                  <p className="text-[0.95rem] font-semibold text-[#1B4838]">
                    {t.mfa.manualSecretLabel}
                  </p>
                  <p className="font-mono text-[1rem] font-bold tracking-wider text-[#0B2E22] break-all select-all">
                    {enrollInfo.secret}
                  </p>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-5" noValidate>
            <FormField
              id="mfa-totp-code"
              label={t.mfa.codeLabel}
              required
              error={errorMsg}
            >
              <Input
                id="mfa-totp-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, ""));
                  setErrorMsg(null);
                }}
                placeholder={t.mfa.codePlaceholder}
                className="text-center font-mono text-[1.4rem] tracking-[0.35em]"
                required
              />
            </FormField>

            <BigButton type="submit" disabled={verifying} className="w-full sm:w-full">
              <ShieldCheck aria-hidden="true" />
              <span>
                {verifying ? t.mfa.verifyingButton : t.mfa.verifyButton}
              </span>
            </BigButton>
          </form>
        </div>
      </InfoCard>
    </PageContainer>
  );
}
