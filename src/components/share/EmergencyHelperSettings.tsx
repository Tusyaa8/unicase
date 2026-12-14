import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  HeartHandshake,
  Search,
  ShieldOff,
  UserCheck,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { KindError } from "@/src/components/ui/kind-error";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { emitNotificationsUpdated } from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import type {
  EmergencyHelperCandidate,
  EmergencyHelperRow,
  PatientRow,
} from "@/src/types/database";

interface EmergencyHelperSettingsProps {
  patient: PatientRow;
}

export function EmergencyHelperSettings({
  patient,
}: EmergencyHelperSettingsProps) {
  const { t, language } = useTranslation();
  const { user } = useAuth();

  const [helperRow, setHelperRow] = useState<EmergencyHelperRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Setup state
  const [emailInput, setEmailInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [candidate, setCandidate] = useState<EmergencyHelperCandidate | null>(null);
  const [relation, setRelation] = useState("");
  const [optedIn, setOptedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const isOwner = Boolean(user && patient.owner_user_id === user.id);

  const loadHelper = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from("emergency_helpers")
        .select("*")
        .eq("patient_id", patient.id)
        .maybeSingle();
      setHelperRow((data as EmergencyHelperRow | null) ?? null);
    } finally {
      setLoading(false);
    }
  }, [patient.id, user]);

  useEffect(() => {
    void loadHelper();
  }, [loadHelper]);

  const formatDate = (iso: string | null) => {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleDateString(
        language === "ta" ? "ta-IN" : "en-IN",
        { day: "numeric", month: "short", year: "numeric" }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  const handleFindCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !emailInput.trim()) return;
    setErrorMsg(null);
    setFeedback(null);
    setCandidate(null);
    setSearching(true);
    try {
      const { data, error } = await supabase.rpc(
        "lookup_emergency_helper_candidate",
        { candidate_email: emailInput.trim() }
      );
      if (error) {
        setErrorMsg(error.message || t.emergencyHelper.notFoundError);
        return;
      }
      const rows = (data as EmergencyHelperCandidate[]) ?? [];
      if (rows.length === 0) {
        setErrorMsg(t.emergencyHelper.notFoundError);
        return;
      }
      setCandidate(rows[0]);
    } finally {
      setSearching(false);
    }
  };

  const handleEnable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user?.email || !candidate || !optedIn) return;
    setErrorMsg(null);
    setFeedback(null);
    setSaving(true);
    try {
      const { error: pwError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });
      if (pwError) {
        await supabase.from("audit_logs").insert({
          user_id: user.id,
          patient_id: patient.id,
          action: "consent_password_failed",
          details: {},
        });
        setErrorMsg(t.share.passwordWrong);
        return;
      }

      const cleanRelation = relation.trim() || "Family member";
      const { error } = await supabase.from("emergency_helpers").upsert(
        {
          patient_id: patient.id,
          helper_user_id: candidate.user_id,
          helper_name: candidate.full_name,
          helper_email: emailInput.trim().toLowerCase(),
          relation: cleanRelation,
          is_enabled: true,
          opted_in_by: user.id,
          opted_in_at: new Date().toISOString(),
        },
        { onConflict: "patient_id" }
      );

      if (error) {
        setErrorMsg(error.message || t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: patient.id,
        action: "emergency_helper_enabled",
        details: {
          helper_user_id: candidate.user_id,
          helper_name: candidate.full_name,
          relation: cleanRelation,
        },
      });

      setCandidate(null);
      setEmailInput("");
      setRelation("");
      setOptedIn(false);
      setPassword("");
      setFeedback(
        t.emergencyHelper.enabledSuccess.replace("{name}", candidate.full_name)
      );
      emitNotificationsUpdated();
      await loadHelper();
    } finally {
      setSaving(false);
    }
  };

  const handleDisable = async () => {
    if (!supabase || !user || !helperRow) return;
    setErrorMsg(null);
    setFeedback(null);
    setSaving(true);
    try {
      const { error } = await supabase
        .from("emergency_helpers")
        .update({ is_enabled: false })
        .eq("id", helperRow.id);

      if (error) {
        setErrorMsg(error.message || t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        patient_id: patient.id,
        action: "emergency_helper_disabled",
        details: {
          helper_user_id: helperRow.helper_user_id,
          helper_name: helperRow.helper_name,
        },
      });

      setFeedback(t.emergencyHelper.disabledSuccess);
      emitNotificationsUpdated();
      await loadHelper();
    } finally {
      setSaving(false);
    }
  };

  if (!isOwner) {
    return null;
  }

  const isActive = Boolean(helperRow?.is_enabled);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#CFEBDD] text-[#0F3D2E]">
            <HeartHandshake className="size-6 text-[#1F8A5B]" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <CardTitle>{t.emergencyHelper.sectionTitle}</CardTitle>
            <p className="text-base text-[#2A5C4A]">
              {t.emergencyHelper.sectionSubtitle}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-4 py-3 text-base font-semibold text-[#0F3D2E]"
          >
            <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {loading ? (
          <p className="text-base text-[#2A5C4A]">{t.common.loading}</p>
        ) : isActive && helperRow ? (
          <div className="rounded-xl border-2 border-[#1F8A5B] bg-[#EAF6EF] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#1F8A5B]">
                  {t.emergencyHelper.statusOn.replace("{name}", helperRow.helper_name)}
                </p>
                <p className="text-xl font-bold text-[#0F3D2E]">
                  {helperRow.helper_name} ({helperRow.relation})
                </p>
                {helperRow.helper_email && (
                  <p className="text-sm text-[#2A5C4A]">{helperRow.helper_email}</p>
                )}
                {helperRow.opted_in_at && (
                  <p className="text-sm text-[#2A5C4A]">
                    {t.emergencyHelper.lastUpdatedLabel.replace(
                      "{date}",
                      formatDate(helperRow.opted_in_at)
                    )}
                  </p>
                )}
              </div>

              <Button
                type="button"
                variant="coral"
                size="lg"
                disabled={saving}
                onClick={() => void handleDisable()}
              >
                <ShieldOff aria-hidden="true" />
                <span>
                  {saving
                    ? t.emergencyHelper.disabling
                    : t.emergencyHelper.disableButton}
                </span>
              </Button>
            </div>

            <p className="text-sm text-[#2A5C4A]">{t.emergencyHelper.offDefaultNote}</p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1">
              <p className="text-base font-bold text-[#0F3D2E]">
                {t.emergencyHelper.statusOff}
              </p>
              <p className="text-sm text-[#2A5C4A]">
                {t.emergencyHelper.offDefaultNote}
              </p>
            </div>

            <form onSubmit={handleFindCandidate} className="space-y-3">
              <Label htmlFor={`helper-email-${patient.id}`}>
                {t.emergencyHelper.emailLabel}
              </Label>
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  id={`helper-email-${patient.id}`}
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setCandidate(null);
                  }}
                  placeholder={t.emergencyHelper.emailPlaceholder}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  size="lg"
                  variant="secondary"
                  disabled={searching || !emailInput.trim()}
                >
                  <Search aria-hidden="true" />
                  <span>
                    {searching
                      ? t.emergencyHelper.findingPerson
                      : t.emergencyHelper.findPersonButton}
                  </span>
                </Button>
              </div>
            </form>

            {candidate && (
              <form
                onSubmit={handleEnable}
                className="rounded-xl border-2 border-[#1F8A5B] bg-[#EAF6EF] p-5 space-y-4"
              >
                <div className="flex items-center gap-2.5 text-[#0F3D2E]">
                  <UserCheck className="size-5 text-[#1F8A5B]" aria-hidden="true" />
                  <span className="text-base font-bold">
                    {t.emergencyHelper.foundCandidateLabel}: {candidate.full_name}
                  </span>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`helper-rel-${patient.id}`}>
                    {t.emergencyHelper.relationLabel}
                  </Label>
                  <Input
                    id={`helper-rel-${patient.id}`}
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                    placeholder={t.emergencyHelper.relationPlaceholder}
                  />
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-[#B8DEC9] bg-white p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optedIn}
                    onChange={(e) => setOptedIn(e.target.checked)}
                    className="mt-1 size-5 accent-[#1F8A5B]"
                  />
                  <span className="text-base font-medium text-[#0F3D2E]">
                    {t.emergencyHelper.optInCheckbox}
                  </span>
                </label>

                <div className="space-y-2">
                  <Label htmlFor={`helper-pass-${patient.id}`}>
                    {t.share.passwordLabel}
                  </Label>
                  <Input
                    id={`helper-pass-${patient.id}`}
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.share.passwordPlaceholder}
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={saving || !optedIn || !password}
                >
                  <HeartHandshake aria-hidden="true" />
                  <span>
                    {saving
                      ? t.emergencyHelper.enabling
                      : t.emergencyHelper.enableButton}
                  </span>
                </Button>
              </form>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
