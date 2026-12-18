import { z } from "zod";

/**
 * Canonical stored format in Postgres: +91XXXXXXXXXX
 * (Indian mobile: starts with 6, 7, 8, or 9 followed by 9 digits).
 */
export const INDIAN_MOBILE_E164_REGEX = /^\+91[6-9][0-9]{9}$/;
const INDIAN_MOBILE_10_REGEX = /^[6-9][0-9]{9}$/;

/**
 * Normalizes user-entered Indian mobile numbers into +91XXXXXXXXXX.
 * Accepts:
 *   - 10 digits: 9876543210
 *   - With leading 0: 09876543210
 *   - With 91 prefix: 919876543210
 *   - With +91 prefix: +91 98765 43210 or +91-9876543210
 * Returns null if the value is not a valid Indian mobile number.
 */
export function normalizeIndianMobile(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/[\s\-().]/g, "");
  if (!cleaned) return null;

  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.startsWith("0091")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!INDIAN_MOBILE_10_REGEX.test(digits)) {
    return null;
  }

  return `+91${digits}`;
}

export function createIndianMobileSchema(invalidMessage: string) {
  return z
    .string()
    .trim()
    .refine((value) => normalizeIndianMobile(value) !== null, {
      message: invalidMessage,
    })
    .transform((value) => normalizeIndianMobile(value) as string);
}

export function createSignupSchema(messages: {
  nameRequired: string;
  phoneInvalid: string;
  emailInvalid: string;
  passwordTooShort: string;
}) {
  return z.object({
    accountName: z.string().trim().min(1, messages.nameRequired),
    phone: createIndianMobileSchema(messages.phoneInvalid),
    email: z.string().trim().email(messages.emailInvalid),
    password: z.string().min(8, messages.passwordTooShort),
  });
}

export function createPatientStep2Schema(messages: {
  nameRequired: string;
  dobRequired: string;
  dobFuture: string;
  phoneInvalid: string;
  todayIso: string;
}) {
  return z
    .object({
      patientName: z.string().trim().min(1, messages.nameRequired),
      dob: z
        .string()
        .trim()
        .min(1, messages.dobRequired)
        .refine((val) => val <= messages.todayIso, {
          message: messages.dobFuture,
        }),
      isMinor: z.boolean(),
      phone: z.string().optional().default(""),
    })
    .superRefine((data, ctx) => {
      if (!data.isMinor) {
        if (normalizeIndianMobile(data.phone) === null) {
          ctx.addIssue({
            code: "custom",
            path: ["phone"],
            message: messages.phoneInvalid,
          });
        }
      }
    });
}

export interface SupabaseLikeError {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
}

export interface RegistrationErrorMessages {
  emailExists: string;
  phoneExists: string;
  invalidPhone: string;
  duplicateAdult: string;
  duplicateDependent: string;
  fallback: string;
}

export function mapRegistrationError(
  error: SupabaseLikeError | null | undefined,
  context: "signup" | "create_card",
  messages: RegistrationErrorMessages
): string {
  if (!error) return messages.fallback;

  const code = (error.code ?? "").trim();
  const combined = `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`.toLowerCase();

  // Duplicate email (Supabase Auth)
  if (
    combined.includes("already registered") ||
    combined.includes("already exists") ||
    combined.includes("user_already_exists") ||
    combined.includes("email already")
  ) {
    return messages.emailExists;
  }

  // Unique violations (SQLSTATE 23505) or explicit RPC messages
  const isUniqueViolation =
    code === "23505" ||
    combined.includes("23505") ||
    combined.includes("duplicate key") ||
    combined.includes("unique constraint");

  if (isUniqueViolation) {
    if (
      combined.includes("idx_patients_dependent_unique") ||
      combined.includes("duplicate dependent") ||
      combined.includes("same guardian")
    ) {
      return messages.duplicateDependent;
    }
    if (
      combined.includes("idx_patients_adult_unique") ||
      combined.includes("adult patient") ||
      (context === "create_card" && combined.includes("full_name") && combined.includes("dob"))
    ) {
      return messages.duplicateAdult;
    }
    if (
      combined.includes("idx_profiles_phone_unique") ||
      combined.includes("profiles_phone") ||
      combined.includes("phone number") ||
      combined.includes("phone")
    ) {
      return messages.phoneExists;
    }
    return context === "signup" ? messages.phoneExists : messages.duplicateAdult;
  }

  // Explicit friendly phrases raised by SECURITY DEFINER RPC / triggers
  if (combined.includes("already used by another account")) {
    return messages.phoneExists;
  }
  if (
    combined.includes("already exists with this name") ||
    combined.includes("duplicate adult")
  ) {
    return messages.duplicateAdult;
  }
  if (
    combined.includes("already added under this guardian") ||
    combined.includes("duplicate dependent")
  ) {
    return messages.duplicateDependent;
  }

  // Check violations (SQLSTATE 23514) or phone format errors
  if (
    code === "23514" ||
    combined.includes("chk_profiles_phone_format") ||
    combined.includes("chk_patients_adult_phone_format") ||
    combined.includes("chk_patients_phone_format") ||
    combined.includes("10-digit mobile number") ||
    combined.includes("indian mobile")
  ) {
    return messages.invalidPhone;
  }

  // Supabase Auth wraps handle_new_user() trigger exceptions as "Database error saving new user"
  if (
    context === "signup" &&
    combined.includes("database error saving new user")
  ) {
    return messages.phoneExists;
  }

  return messages.fallback;
}
