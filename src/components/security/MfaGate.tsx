import { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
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

      // Enroll a fresh TOTP factor (clean up unverified leftovers first if present)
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
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-10">
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (aal2Ready) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-xl bg-[#CFEBDD] px-3.5 py-2 text-sm font-semibold text-[#0F3D2E]">
          <ShieldCheck className="size-4 text-[#1F8A5B]" aria-hidden="true" />
          <span>AAL2</span>
        </div>
        <h1 className="text-3xl font-bold text-[#0F3D2E]">
          {needsEnrollment ? t.mfa.setupTitle : t.mfa.challengeTitle}
        </h1>
        <p className="text-lg text-[#2A5C4A]">
          {needsEnrollment ? t.mfa.setupSubtitle : t.mfa.challengeSubtitle}
        </p>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-[#1F8A5B]" aria-hidden="true" />
            <span>
              {needsEnrollment ? t.mfa.setupTitle : t.mfa.challengeTitle}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {needsEnrollment && enrollInfo && (
            <div className="space-y-4">
              <p className="text-base text-[#0F3D2E]">{t.mfa.step1Qr}</p>
              <div className="flex justify-center rounded-2xl border border-[#B8DEC9] bg-white p-5">
                {enrollInfo.uri ? (
                  <QRCodeSVG
                    value={enrollInfo.uri}
                    size={200}
                    level="M"
                    fgColor="#0F3D2E"
                    bgColor="#FFFFFF"
                  />
                ) : enrollInfo.qrCode ? (
                  <img
                    src={enrollInfo.qrCode}
                    alt={t.mfa.setupTitle}
                    className="size-48"
                  />
                ) : null}
              </div>

              {enrollInfo.secret && (
                <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1">
                  <p className="text-sm text-[#2A5C4A]">
                    {t.mfa.manualSecretLabel}
                  </p>
                  <p className="font-mono text-base font-bold tracking-wider text-[#0F3D2E] break-all select-all">
                    {enrollInfo.secret}
                  </p>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mfa-totp-code">{t.mfa.codeLabel}</Label>
              <Input
                id="mfa-totp-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder={t.mfa.codePlaceholder}
                className="text-center font-mono text-2xl tracking-[0.35em]"
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={verifying}
              className="w-full"
            >
              <ShieldCheck aria-hidden="true" />
              <span>
                {verifying ? t.mfa.verifyingButton : t.mfa.verifyButton}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
