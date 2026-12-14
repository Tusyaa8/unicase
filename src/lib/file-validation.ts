import { z } from "zod";

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/dicom",
  "application/dicom+json",
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
  "audio/aac",
  "audio/x-m4a",
] as const;

const EXTENSION_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  dcm: "application/dicom",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
  webm: "audio/webm",
  aac: "audio/aac",
};

export const ACCEPTED_FILE_INPUT =
  ".jpg,.jpeg,.png,.heic,.heif,.pdf,.doc,.docx,.dcm,.mp3,.m4a,.wav,.ogg,.aac,.webm,image/jpeg,image/png,image/heic,image/heif,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/dicom,audio/*";

export const sanitizeFilenameSchema = z
  .string()
  .transform((raw) => {
    const base = raw.split(/[/\\]/).pop() ?? "report";
    const ascii = base
      .normalize("NFKD")
      .replace(/[^\x20-\x7E]/g, "")
      .replace(/\.\.+/g, ".")
      .replace(/[^A-Za-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const safe = ascii.length > 0 ? ascii : "report";
    if (safe.length <= 80) return safe;
    const dotIndex = safe.lastIndexOf(".");
    if (dotIndex > 0 && safe.length - dotIndex <= 10) {
      const ext = safe.slice(dotIndex);
      return `${safe.slice(0, 80 - ext.length)}${ext}`;
    }
    return safe.slice(0, 80);
  });

export function sanitizeFilename(rawName: string): string {
  return sanitizeFilenameSchema.parse(rawName);
}

const fileUploadSchema = z
  .object({
    name: sanitizeFilenameSchema,
    size: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
    type: z.string(),
  })
  .superRefine((val, ctx) => {
    const ext = val.name.split(".").pop()?.toLowerCase() ?? "";
    const resolved =
      val.type && (ALLOWED_MIME_TYPES as readonly string[]).includes(val.type)
        ? val.type
        : EXTENSION_TO_MIME[ext];
    if (!resolved) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "unsupported_type",
      });
    }
  });

export type FileValidationResult =
  | {
      ok: true;
      safeName: string;
      resolvedMime: string;
      sizeBytes: number;
    }
  | {
      ok: false;
      reason: "too_large" | "unsupported_type" | "empty_file";
      sizeMb: string;
    };

export function validateUploadFile(file: File): FileValidationResult {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  if (file.size <= 0) {
    return { ok: false, reason: "empty_file", sizeMb };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, reason: "too_large", sizeMb };
  }

  const parsed = fileUploadSchema.safeParse({
    name: file.name,
    size: file.size,
    type: file.type,
  });

  if (!parsed.success) {
    return { ok: false, reason: "unsupported_type", sizeMb };
  }

  const ext = parsed.data.name.split(".").pop()?.toLowerCase() ?? "";
  const resolvedMime =
    parsed.data.type &&
    (ALLOWED_MIME_TYPES as readonly string[]).includes(parsed.data.type)
      ? parsed.data.type
      : (EXTENSION_TO_MIME[ext] ?? "application/octet-stream");

  return {
    ok: true,
    safeName: parsed.data.name,
    resolvedMime,
    sizeBytes: parsed.data.size,
  };
}

export function buildMedicalFilePath(
  patientId: string,
  safeName: string
): string {
  const uniqueId = crypto.randomUUID();
  return `${patientId}/${uniqueId}-${safeName}`;
}

export const uploadMetadataSchema = z.object({
  category: z.enum([
    "prescription",
    "lab_report",
    "scan_xray",
    "discharge_summary",
    "vaccination",
    "surgery_record",
    "allergy_record",
    "insurance",
    "other",
  ]),
  title: z.string().trim().min(1).max(200),
  reportDate: z
    .string()
    .trim()
    .refine(
      (d) => !d || /^\d{4}-\d{2}-\d{2}$/.test(d),
      "Invalid date format"
    ),
  hospitalId: z.string().trim(),
  doctorName: z.string().trim().max(120),
  tagsRaw: z.string().trim().max(240),
  notes: z.string().trim().max(1000),
});

export const familyHistorySchema = z.object({
  relation: z.string().trim().min(1).max(80),
  condition: z.string().trim().min(1).max(120),
  onsetAge: z
    .number()
    .int()
    .min(0)
    .max(120)
    .nullable(),
  notes: z.string().trim().max(500).nullable(),
});

export const vitalsSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bpSystolic: z.number().int().min(40).max(300).nullable(),
  bpDiastolic: z.number().int().min(20).max(200).nullable(),
  pulse: z.number().int().min(20).max(250).nullable(),
  temperature: z.number().min(30).max(45).nullable(),
  heightCm: z.number().min(30).max(250).nullable(),
  weightKg: z.number().min(1).max(300).nullable(),
});

export const MAX_CREDENTIAL_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export const CREDENTIAL_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
  "application/pdf",
] as const;

export const ACCEPTED_CREDENTIAL_INPUT =
  ".jpg,.jpeg,.png,.heic,.heif,.pdf,image/jpeg,image/png,image/heic,image/heif,application/pdf";

export function validateCredentialFile(file: File): FileValidationResult {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  if (file.size <= 0) {
    return { ok: false, reason: "empty_file", sizeMb };
  }
  if (file.size > MAX_CREDENTIAL_SIZE_BYTES) {
    return { ok: false, reason: "too_large", sizeMb };
  }
  const safeName = sanitizeFilename(file.name);
  const ext = safeName.split(".").pop()?.toLowerCase() ?? "";
  const resolved =
    file.type && (CREDENTIAL_MIME_TYPES as readonly string[]).includes(file.type)
      ? file.type
      : EXTENSION_TO_MIME[ext];
  if (
    !resolved ||
    !(CREDENTIAL_MIME_TYPES as readonly string[]).includes(resolved)
  ) {
    return { ok: false, reason: "unsupported_type", sizeMb };
  }
  return {
    ok: true,
    safeName,
    resolvedMime: resolved,
    sizeBytes: file.size,
  };
}

export function buildCredentialFilePath(
  userId: string,
  safeName: string
): string {
  const uniqueId = crypto.randomUUID();
  return `${userId}/${uniqueId}-${safeName}`;
}

