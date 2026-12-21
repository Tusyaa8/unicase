import { Check, Lock, ShieldCheck, X } from "lucide-react";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import {
  SHAREABLE_CATEGORIES,
  type DurationOption,
} from "@/src/lib/sharing";
import { useTranslation } from "@/src/i18n/LanguageContext";
import type {
  FileCategory,
  ShareScopeCategory,
  VerifiedDoctorViewRow,
} from "@/src/types/database";
import { cn } from "@/src/lib/utils";

export interface PrimaryDoctorConsentState {
  decision: "no" | "yes";
  mode: "all" | "categories";
  categories: ShareScopeCategory[];
  duration: DurationOption;
  password: string;
}

interface PrimaryDoctorConsentCardProps {
  idPrefix: string;
  doctor: VerifiedDoctorViewRow | null;
  doctorNameFallback?: string;
  value: PrimaryDoctorConsentState;
  onChange: (next: PrimaryDoctorConsentState) => void;
  passwordError?: string | null;
  categoryError?: string | null;
}

export function PrimaryDoctorConsentCard({
  idPrefix,
  doctor,
  doctorNameFallback,
  value,
  onChange,
  passwordError,
  categoryError,
}: PrimaryDoctorConsentCardProps) {
  const { t } = useTranslation();

  const doctorName =
    doctor?.display_name || doctorNameFallback || t.healthCard.doctorLabel;
  const hasLiveLogin = Boolean(doctor?.doctor_user_id);

  const getCategoryLabel = (cat: ShareScopeCategory): string => {
    if (cat === "family_history") return t.records.familyHistoryButton;
    if (cat === "vitals") return t.records.vitalsButton;
    if (cat in t.share.extraCategories) {
      return t.share.extraCategories[
        cat as keyof typeof t.share.extraCategories
      ];
    }
    return t.records.categories[cat as FileCategory];
  };

  const toggleCategory = (cat: ShareScopeCategory) => {
    const exists = value.categories.includes(cat);
    const nextCats = exists
      ? value.categories.filter((c) => c !== cat)
      : [...value.categories, cat];
    onChange({ ...value, categories: nextCats });
  };

  return (
    <div className="rounded-2xl border-2 border-[#17724B] bg-[#F1F8F4] p-4 sm:p-6 space-y-5 min-w-0">
      <div className="flex items-start gap-3 min-w-0">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D5EDE0] text-[#17724B]">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </span>
        <div className="space-y-1 min-w-0">
          <h3 className="text-[1.15rem] font-bold text-[#0B2E22] break-words">
            {t.share.primaryDoctorConsentTitle.replace("{doctor}", doctorName)}
          </h3>
          <p className="text-[0.95rem] text-[#1B4838] leading-relaxed break-words">
            {t.share.primaryDoctorConsentBody.replace("{doctor}", doctorName)}
          </p>
        </div>
      </div>

      {!hasLiveLogin ? (
        <p className="rounded-xl border-2 border-[#76B292] bg-white px-4 py-3 text-[0.95rem] text-[#1B4838] break-words">
          {t.share.primaryDoctorDemoNote}
        </p>
      ) : (
        <>
          <div
            role="group"
            aria-label={t.share.primaryDoctorConsentTitle.replace(
              "{doctor}",
              doctorName
            )}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
          >
            <button
              type="button"
              aria-pressed={value.decision === "yes"}
              onClick={() => onChange({ ...value, decision: "yes" })}
              className={cn(
                "flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3 text-[1rem] font-bold transition-colors cursor-pointer",
                value.decision === "yes"
                  ? "border-[#17724B] bg-[#17724B] text-white"
                  : "border-[#17724B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
              )}
            >
              <Check className="size-5 shrink-0" aria-hidden="true" />
              <span>
                {t.share.primaryDoctorYesAllow.replace("{doctor}", doctorName)}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={value.decision === "no"}
              onClick={() => onChange({ ...value, decision: "no" })}
              className={cn(
                "flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-3 text-[1rem] font-bold transition-colors cursor-pointer",
                value.decision === "no"
                  ? "border-[#0B2E22] bg-[#D5EDE0] text-[#0B2E22]"
                  : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
              )}
            >
              <X className="size-5 shrink-0" aria-hidden="true" />
              <span>{t.share.noNotNow}</span>
            </button>
          </div>

          {value.decision === "no" ? (
            <p className="rounded-xl border-2 border-[#76B292] bg-white px-4 py-3 text-[0.95rem] text-[#1B4838] break-words">
              {t.share.primaryDoctorNoNote.replace("{doctor}", doctorName)}
            </p>
          ) : (
            <div className="space-y-5 rounded-xl border-2 border-[#76B292] bg-white p-4 sm:p-5 min-w-0">
              {/* What to share */}
              <div className="space-y-3">
                <p className="text-[1rem] font-bold text-[#0B2E22]">
                  {t.share.scopeLabel}
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    aria-pressed={value.mode === "all"}
                    onClick={() => onChange({ ...value, mode: "all" })}
                    className={cn(
                      "min-h-[56px] w-full rounded-xl border-2 px-4 py-3 text-left text-[1rem] font-bold cursor-pointer",
                      value.mode === "all"
                        ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                        : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#F1F8F4]"
                    )}
                  >
                    {t.share.scopeAll}
                  </button>
                  <button
                    type="button"
                    aria-pressed={value.mode === "categories"}
                    onClick={() => onChange({ ...value, mode: "categories" })}
                    className={cn(
                      "min-h-[56px] w-full rounded-xl border-2 px-4 py-3 text-left text-[1rem] font-bold cursor-pointer",
                      value.mode === "categories"
                        ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                        : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#F1F8F4]"
                    )}
                  >
                    {t.share.scopePick}
                  </button>
                </div>

                {value.mode === "categories" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {SHAREABLE_CATEGORIES.map((cat) => {
                      const checked = value.categories.includes(cat);
                      return (
                        <label
                          key={cat}
                          className={cn(
                            "flex min-h-[56px] items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-[0.95rem] font-bold cursor-pointer",
                            checked
                              ? "border-[#17724B] bg-[#F1F8F4] text-[#0B2E22]"
                              : "border-[#76B292] bg-white text-[#1B4838]"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat)}
                            className="size-5 shrink-0 accent-[#17724B]"
                          />
                          <span className="min-w-0 break-words">
                            {getCategoryLabel(cat)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {categoryError && (
                  <p role="alert" className="text-[0.95rem] font-bold text-[#B5301B]">
                    {categoryError}
                  </p>
                )}
              </div>

              {/* For how long */}
              <FormField
                id={`${idPrefix}-primary-consent-duration`}
                label={t.share.durationLabel}
              >
                <select
                  id={`${idPrefix}-primary-consent-duration`}
                  value={value.duration}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      duration: e.target.value as DurationOption,
                    })
                  }
                  className="flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22]"
                >
                  <option value="1d">{t.share.durationToday}</option>
                  <option value="7d">{t.share.durationWeek}</option>
                  <option value="30d">{t.share.durationMonth}</option>
                  <option value="until_stop">{t.share.durationUntilStop}</option>
                </select>
              </FormField>

              {/* Password confirmation */}
              <FormField
                id={`${idPrefix}-primary-consent-password`}
                label={t.share.passwordLabel}
                required
                hint={t.share.passwordHint}
                error={passwordError}
              >
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 size-5 text-[#17724B]"
                    aria-hidden="true"
                  />
                  <Input
                    id={`${idPrefix}-primary-consent-password`}
                    type="password"
                    autoComplete="current-password"
                    value={value.password}
                    onChange={(e) =>
                      onChange({ ...value, password: e.target.value })
                    }
                    placeholder={t.share.passwordPlaceholder}
                    className="pl-12"
                  />
                </div>
              </FormField>
            </div>
          )}
        </>
      )}
    </div>
  );
}
