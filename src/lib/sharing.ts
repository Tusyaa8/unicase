import type { ShareScopeCategory } from "@/src/types/database";

export type DurationOption = "1d" | "7d" | "30d" | "until_stop";

export const SHAREABLE_CATEGORIES: ShareScopeCategory[] = [
  "prescription",
  "lab_report",
  "scan_xray",
  "discharge_summary",
  "vaccination",
  "surgery_record",
  "allergy_record",
  "insurance",
  "other",
  "family_history",
  "vitals",
  "allergies",
  "conditions",
  "medicines",
  "surgeries",
  "vaccinations",
  "visits",
  "clinical_notes",
];

export const DEFAULT_SELECTED_CATEGORIES: ShareScopeCategory[] = [
  "prescription",
  "lab_report",
  "allergy_record",
  "vitals",
];

export function computeExpiryIso(duration: DurationOption): string | null {
  const now = Date.now();
  if (duration === "1d") return new Date(now + 1 * 24 * 60 * 60 * 1000).toISOString();
  if (duration === "7d") return new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
  if (duration === "30d") return new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
  return null;
}

export function durationToDays(duration: DurationOption): number {
  if (duration === "1d") return 1;
  if (duration === "7d") return 7;
  if (duration === "30d") return 30;
  return 0;
}
