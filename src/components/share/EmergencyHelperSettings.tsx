import { useCallback, useEffect, useState } from "react";
import {
  HeartHandshake,
  Search,
  ShieldOff,
  UserCheck,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { useToast } from "@/src/components/ui/toast";
import { Input } from "@/src/components/ui/input";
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
  const { showToast } = useToast();
  const { user } = useAuth();

  const [helperRow, setHelperRow] = useState<EmergencyHelperRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDisableOpen, setConfirmDisableOpen] = useState(false);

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

      const candidateName = candidate.full_name;
      setCandidate(null);
      setEmailInput("");
      setRelation("");
      setOptedIn(false);
      setPassword("");
      showToast(
        t.emergencyHelper.enabledSuccess.replace("{name}", candidateName),
        "success"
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

      setConfirmDisableOpen(false);
      showToast(t.emergencyHelper.disabledSuccess, "info");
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
    <>
      <InfoCard
        title={t.emergencyHelper.sectionTitle}
        description={t.emergencyHelper.sectionSubtitle}
        icon={
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
            <HeartHandshake className="size-5" aria-hidden="true" />
          </span>
        }
      >
        <div className="space-y-5 min-w-0">
          {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

          {loading ? (
            <p className="text-[1rem] text-[#1B4838]">{t.common.loading}</p>
          ) : isActive && helperRow ? (
            <div className="rounded-xl border-2 border-[#17724B] bg-[#F1F8F4] p-4 sm:p-5 space-y-4 min-w-0">
              <div className="space-y-1 min-w-0">
                <p className="text-[0.9rem] font-bold text-[#17724B]">
                  {t.emergencyHelper.statusOn.replace("{name}", helperRow.helper_name)}
                </p>
                <p className="text-[1.15rem] font-bold text-[#0B2E22] break-words">
                  {helperRow.helper_name} ({helperRow.relation})
                </p>
                {helperRow.helper_email && (
                  <p className="text-[0.95rem] text-[#1B4838] break-all">
                    {helperRow.helper_email}
                  </p>
                )}
                {helperRow.opted_in_at && (
                  <p className="text-[0.9rem] text-[#1B4838]">
                    {t.emergencyHelper.lastUpdatedLabel.replace(
                      "{date}",
                      formatDate(helperRow.opted_in_at)
                    )}
                  </p>
                )}
              </div>

              <BigButton
                type="button"
                variant="coral"
                disabled={saving}
                onClick={() => setConfirmDisableOpen(true)}
              >
                <ShieldOff aria-hidden="true" />
                <span>
                  {saving
                    ? t.emergencyHelper.disabling
                    : t.emergencyHelper.disableButton}
                </span>
              </BigButton>

              <p className="text-[0.9rem] text-[#1B4838]">
                {t.emergencyHelper.offDefaultNote}
              </p>
            </div>
          ) : (
            <div className="space-y-5 min-w-0">
              <div className="rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] p-4 space-y-1">
                <p className="text-[1rem] font-bold text-[#0B2E22]">
                  {t.emergencyHelper.statusOff}
                </p>
                <p className="text-[0.95rem] text-[#1B4838]">
                  {t.emergencyHelper.offDefaultNote}
                </p>
              </div>

              <form onSubmit={handleFindCandidate} className="space-y-4">
                <FormField
                  id={`helper-email-${patient.id}`}
                  label={t.emergencyHelper.emailLabel}
                >
                  <Input
                    id={`helper-email-${patient.id}`}
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setCandidate(null);
                    }}
                    placeholder={t.emergencyHelper.emailPlaceholder}
                  />
                </FormField>

                <BigButton
                  type="submit"
                  variant="outline"
                  disabled={searching || !emailInput.trim()}
                >
                  <Search aria-hidden="true" />
                  <span>
                    {searching
                      ? t.emergencyHelper.findingPerson
                      : t.emergencyHelper.findPersonButton}
                  </span>
                </BigButton>
              </form>

              {candidate && (
                <form
                  onSubmit={handleEnable}
                  className="rounded-xl border-2 border-[#17724B] bg-[#F1F8F4] p-4 sm:p-5 space-y-4 min-w-0"
                >
                  <div className="flex items-center gap-2.5 text-[#0B2E22]">
                    <UserCheck className="size-5 shrink-0 text-[#17724B]" aria-hidden="true" />
                    <span className="text-[1rem] font-bold break-words">
                      {t.emergencyHelper.foundCandidateLabel}: {candidate.full_name}
                    </span>
                  </div>

                  <FormField
                    id={`helper-rel-${patient.id}`}
                    label={t.emergencyHelper.relationLabel}
                  >
                    <Input
                      id={`helper-rel-${patient.id}`}
                      value={relation}
                      onChange={(e) => setRelation(e.target.value)}
                      placeholder={t.emergencyHelper.relationPlaceholder}
                    />
                  </FormField>

                  <label className="flex min-h-[56px] items-start gap-3 rounded-xl border-2 border-[#76B292] bg-white p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={optedIn}
                      onChange={(e) => setOptedIn(e.target.checked)}
                      className="mt-1 size-5 shrink-0 accent-[#17724B]"
                    />
                    <span className="text-[1rem] font-semibold text-[#0B2E22]">
                      {t.emergencyHelper.optInCheckbox}
                    </span>
                  </label>

                  <FormField
                    id={`helper-pass-${patient.id}`}
                    label={t.share.passwordLabel}
                    required
                  >
                    <Input
                      id={`helper-pass-${patient.id}`}
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t.share.passwordPlaceholder}
                    />
                  </FormField>

                  <BigButton
                    type="submit"
                    disabled={saving || !optedIn || !password}
                  >
                    <HeartHandshake aria-hidden="true" />
                    <span>
                      {saving
                        ? t.emergencyHelper.enabling
                        : t.emergencyHelper.enableButton}
                    </span>
                  </BigButton>
                </form>
              )}
            </div>
          )}
        </div>
      </InfoCard>

      <ConfirmDialog
        open={confirmDisableOpen}
        description={t.confirmDialog.disableHelperBody}
        confirmLabel={t.emergencyHelper.disableButton}
        cancelLabel={t.confirmDialog.cancelButton}
        busy={saving}
        onCancel={() => setConfirmDisableOpen(false)}
        onConfirm={() => void handleDisable()}
      />
    </>
  );
}
