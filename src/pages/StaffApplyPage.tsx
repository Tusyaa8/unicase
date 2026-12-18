import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardPlus,
  FileUp,
  LogIn,
  ShieldCheck,
  Stethoscope,
  UserPlus,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { InfoCard } from "@/src/components/ui/info-card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  ACCEPTED_CREDENTIAL_INPUT,
  buildCredentialFilePath,
  validateCredentialFile,
} from "@/src/lib/file-validation";
import { fetchDirectory } from "@/src/lib/directory";
import { supabase } from "@/src/lib/supabase";
import type { DoctorRow, HospitalRow, NurseRow } from "@/src/types/database";

const SPECIALTY_OPTIONS = [
  "General Medicine",
  "Cardiology",
  "Pediatrics",
  "Orthopedics",
  "Gynecology",
  "ENT",
  "Dermatology",
  "Diabetology",
  "Neurology",
  "Ophthalmology",
  "Other",
];

const selectClasses =
  "flex min-h-[56px] w-full min-w-0 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] text-[#0B2E22] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#0B2E22] focus-visible:ring-offset-2";

interface StaffApplyPageProps {
  mode: "doctor" | "nurse";
}

export function StaffApplyPage({ mode }: StaffApplyPageProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();

  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [existingDoctor, setExistingDoctor] = useState<DoctorRow | null>(null);
  const [existingNurse, setExistingNurse] = useState<NurseRow | null>(null);
  const [loading, setLoading] = useState(false);

  // Application form state
  const [fullName, setFullName] = useState("");
  const [regNo, setRegNo] = useState("");
  const [council, setCouncil] = useState("");
  const [specialty, setSpecialty] = useState("General Medicine");
  const [hospitalId, setHospitalId] = useState("");
  const [officialEmail, setOfficialEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedOk, setSubmittedOk] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const [directoryRes, existingRes] = await Promise.all([
        fetchDirectory(),
        mode === "doctor"
          ? supabase
              .from("doctors")
              .select("*, hospitals:hospital_id(name, city)")
              .eq("user_id", user.id)
              .maybeSingle()
          : supabase
              .from("nurses")
              .select("*, hospitals:hospital_id(name, city)")
              .eq("user_id", user.id)
              .maybeSingle(),
      ]);

      setHospitals(directoryRes.hospitals);

      if (mode === "doctor") {
        setExistingDoctor((existingRes.data as DoctorRow | null) ?? null);
        setExistingNurse(null);
      } else {
        setExistingNurse((existingRes.data as NurseRow | null) ?? null);
        setExistingDoctor(null);
      }
    } finally {
      setLoading(false);
    }
  }, [user, mode]);

  useEffect(() => {
    if (isConfigured && user) {
      void loadData();
    }
  }, [isConfigured, user, loadData]);

  useEffect(() => {
    if (profile?.full_name && !fullName) {
      setFullName(profile.full_name);
    }
    if (user?.email && !officialEmail) {
      setOfficialEmail(user.email);
    }
    if (profile?.phone && !phone) {
      setPhone(profile.phone);
    }
  }, [profile?.full_name, profile?.phone, user?.email, fullName, officialEmail, phone]);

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
    if (!supabase || !user) return;
    setErrorMsg(null);
    const nextErrors: Record<string, string> = {};

    if (!fullName.trim()) nextErrors.fullName = t.register.errors.nameRequired;
    if (!regNo.trim()) nextErrors.regNo = t.register.errors.fixBeforeContinuing;
    if (mode === "doctor" && !council.trim()) {
      nextErrors.council = t.register.errors.fixBeforeContinuing;
    }
    if (!hospitalId) nextErrors.hospitalId = t.register.errors.fixBeforeContinuing;
    if (!officialEmail.trim()) {
      nextErrors.officialEmail = t.register.errors.invalidEmail;
    }
    if (!phone.trim()) nextErrors.phone = t.register.errors.fixBeforeContinuing;
    if (!idFile) nextErrors.idFile = t.doctor.missingDocsError;
    if (!certFile) nextErrors.certFile = t.doctor.missingDocsError;

    if (idFile) {
      const idCheck = validateCredentialFile(idFile);
      if (!idCheck.ok) {
        nextErrors.idFile =
          idCheck.reason === "too_large"
            ? t.records.upload.errors.tooLarge
                .replace("{name}", idFile.name)
                .replace("{size}", idCheck.sizeMb)
            : t.records.upload.errors.unsupportedType.replace("{name}", idFile.name);
      }
    }

    if (certFile) {
      const certCheck = validateCredentialFile(certFile);
      if (!certCheck.ok) {
        nextErrors.certFile =
          certCheck.reason === "too_large"
            ? t.records.upload.errors.tooLarge
                .replace("{name}", certFile.name)
                .replace("{size}", certCheck.sizeMb)
            : t.records.upload.errors.unsupportedType.replace("{name}", certFile.name);
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return;
    }

    setFieldErrors({});
    if (!idFile || !certFile) return;

    const idCheck = validateCredentialFile(idFile);
    const certCheck = validateCredentialFile(certFile);
    if (!idCheck.ok || !certCheck.ok) return;

    setSubmitting(true);
    try {
      const idPath = buildCredentialFilePath(user.id, idCheck.safeName);
      const certPath = buildCredentialFilePath(user.id, certCheck.safeName);

      const [idUpload, certUpload] = await Promise.all([
        supabase.storage.from("credentials").upload(idPath, idFile, {
          contentType: idCheck.resolvedMime,
          upsert: false,
        }),
        supabase.storage.from("credentials").upload(certPath, certFile, {
          contentType: certCheck.resolvedMime,
          upsert: false,
        }),
      ]);

      if (idUpload.error || certUpload.error) {
        setErrorMsg(
          t.records.upload.errors.uploadFailed.replace("{name}", idFile.name)
        );
        return;
      }

      if (mode === "doctor") {
        const displayName = fullName.trim().toLowerCase().startsWith("dr.")
          ? fullName.trim()
          : `Dr. ${fullName.trim()}`;

        const payload = {
          user_id: user.id,
          display_name: displayName,
          registration_no: regNo.trim(),
          council: council.trim(),
          specialty,
          hospital_id: hospitalId,
          official_email: officialEmail.trim(),
          phone: phone.trim(),
          id_document_path: idPath,
          certificate_path: certPath,
          status: "pending" as const,
          is_demo: false,
        };

        const dbRes = existingDoctor
          ? await supabase
              .from("doctors")
              .update({
                ...payload,
                rejection_reason: null,
              })
              .eq("id", existingDoctor.id)
          : await supabase.from("doctors").insert(payload);

        if (dbRes.error) {
          setErrorMsg(t.share.errorAction);
          return;
        }

        await supabase.from("audit_logs").insert({
          user_id: user.id,
          action: "doctor_application_submitted",
          details: { registration_no: regNo.trim(), hospital_id: hospitalId },
        });
      } else {
        const payload = {
          user_id: user.id,
          hospital_id: hospitalId,
          full_name: fullName.trim(),
          registration_no: regNo.trim(),
          official_email: officialEmail.trim(),
          phone: phone.trim(),
          id_document_path: idPath,
          certificate_path: certPath,
          status: "pending" as const,
        };

        const dbRes = existingNurse
          ? await supabase
              .from("nurses")
              .update({
                ...payload,
                rejection_reason: null,
              })
              .eq("id", existingNurse.id)
          : await supabase.from("nurses").insert(payload);

        if (dbRes.error) {
          setErrorMsg(t.share.errorAction);
          return;
        }

        await supabase.from("audit_logs").insert({
          user_id: user.id,
          action: "nurse_application_submitted",
          details: { registration_no: regNo.trim(), hospital_id: hospitalId },
        });
      }

      setSubmittedOk(true);
      showToast(t.doctor.pendingBody, "success");
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    mode === "doctor" ? t.doctor.applyTitle : t.doctor.nurseApplyTitle;
  const subtitle =
    mode === "doctor" ? t.doctor.applySubtitle : t.doctor.nurseApplySubtitle;

  if (!isConfigured) {
    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">{subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loading) {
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

  if (!user) {
    const gate =
      mode === "doctor" ? t.authGates.doctorApply : t.authGates.nurseApply;
    const loginHref =
      mode === "doctor" ? "/login?role=doctor" : "/login?role=nurse";
    const GateIcon = mode === "doctor" ? Stethoscope : ClipboardPlus;

    return (
      <PageContainer maxWidth="narrow">
        <div className="space-y-2">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-semibold text-[#0B2E22] break-words">
            {gate.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">{subtitle}</p>
        </div>
        <EmptyState
          icon={<GateIcon className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={gate.title}
          description={gate.body}
          action={
            <BigButton asChild>
              <Link to={loginHref}>
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{gate.secondaryCta}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const currentStatus =
    mode === "doctor" ? existingDoctor?.status : existingNurse?.status;
  const rejectionReason =
    mode === "doctor"
      ? existingDoctor?.rejection_reason
      : existingNurse?.rejection_reason;

  if (currentStatus === "pending") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {title}
        </h1>
        <WaitingStatus message={t.doctor.pendingBody} />
      </PageContainer>
    );
  }

  if (currentStatus === "verified") {
    return (
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {title}
        </h1>
        <Card className="border-2 border-[#17724B]">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <CheckCircle2 className="size-7 text-[#17724B] shrink-0" aria-hidden="true" />
              <p className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
                {t.mfa.verifiedSuccess}
              </p>
            </div>
            <BigButton asChild>
              <Link to={mode === "doctor" ? "/doctor" : "/nurse"}>
                <ShieldCheck aria-hidden="true" />
                <span>{mode === "doctor" ? t.doctor.title : t.nurse.title}</span>
              </Link>
            </BigButton>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth="narrow">
      <div className="space-y-2">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {title}
        </h1>
        <p className="text-[1rem] text-[#1B4838] break-words">{subtitle}</p>
      </div>

      {currentStatus === "rejected" && (
        <AllergyWarning
          message={`${t.doctor.rejectedTitle}${rejectionReason ? ` — ${t.doctor.rejectedReasonLabel}: ${rejectionReason}` : ""}`}
        />
      )}

      {submittedOk && <WaitingStatus message={t.doctor.pendingBody} />}

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <InfoCard title={title}>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <FormField
            id="apply-full-name"
            label={t.doctor.displayNameLabel}
            required
            error={fieldErrors.fullName}
          >
            <Input
              id="apply-full-name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError("fullName");
              }}
              placeholder={t.doctor.displayNamePlaceholder}
              required
            />
          </FormField>

          <FormField
            id="apply-reg-no"
            label={t.doctor.regNoLabel}
            required
            error={fieldErrors.regNo}
          >
            <Input
              id="apply-reg-no"
              value={regNo}
              onChange={(e) => {
                setRegNo(e.target.value);
                clearFieldError("regNo");
              }}
              placeholder={t.doctor.regNoPlaceholder}
              required
            />
          </FormField>

          {mode === "doctor" && (
            <FormField
              id="apply-council"
              label={t.doctor.councilLabel}
              required
              error={fieldErrors.council}
            >
              <Input
                id="apply-council"
                value={council}
                onChange={(e) => {
                  setCouncil(e.target.value);
                  clearFieldError("council");
                }}
                placeholder={t.doctor.councilPlaceholder}
                required
              />
            </FormField>
          )}

          {mode === "doctor" && (
            <FormField id="apply-specialty" label={t.doctor.specialtyLabel}>
              <select
                id="apply-specialty"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className={selectClasses}
              >
                {SPECIALTY_OPTIONS.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </FormField>
          )}

          <FormField
            id="apply-hospital"
            label={t.doctor.hospitalLabel}
            required
            error={fieldErrors.hospitalId}
          >
            <select
              id="apply-hospital"
              value={hospitalId}
              onChange={(e) => {
                setHospitalId(e.target.value);
                clearFieldError("hospitalId");
              }}
              required
              className={selectClasses}
            >
              <option value="">{t.doctor.selectHospitalPlaceholder}</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.city})
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="apply-email"
            label={t.doctor.officialEmailLabel}
            required
            error={fieldErrors.officialEmail}
          >
            <Input
              id="apply-email"
              type="email"
              value={officialEmail}
              onChange={(e) => {
                setOfficialEmail(e.target.value);
                clearFieldError("officialEmail");
              }}
              placeholder={t.doctor.officialEmailPlaceholder}
              required
            />
          </FormField>

          <FormField
            id="apply-phone"
            label={t.doctor.phoneLabel}
            required
            error={fieldErrors.phone}
          >
            <Input
              id="apply-phone"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearFieldError("phone");
              }}
              placeholder={t.doctor.phonePlaceholder}
              required
            />
          </FormField>

          <div className="rounded-xl border-2 border-[#75B293] bg-[#E3F2EA] p-5 space-y-5">
            <p className="text-[0.95rem] font-semibold text-[#0B2E22] break-words">
              {t.doctor.docHelpHint}
            </p>

            <FormField
              id="apply-id-doc"
              label={t.doctor.idDocLabel}
              required
              error={fieldErrors.idFile}
            >
              <Input
                id="apply-id-doc"
                type="file"
                accept={ACCEPTED_CREDENTIAL_INPUT}
                onChange={(e) => {
                  setIdFile(e.target.files?.[0] ?? null);
                  clearFieldError("idFile");
                }}
                required
                className="py-3"
              />
            </FormField>

            <FormField
              id="apply-cert-doc"
              label={t.doctor.certDocLabel}
              required
              error={fieldErrors.certFile}
            >
              <Input
                id="apply-cert-doc"
                type="file"
                accept={ACCEPTED_CREDENTIAL_INPUT}
                onChange={(e) => {
                  setCertFile(e.target.files?.[0] ?? null);
                  clearFieldError("certFile");
                }}
                required
                className="py-3"
              />
            </FormField>
          </div>

          <BigButton type="submit" disabled={submitting}>
            <FileUp aria-hidden="true" />
            <span>
              {submitting
                ? t.doctor.submittingCredentials
                : t.doctor.submitCredentialsButton}
            </span>
          </BigButton>
        </form>
      </InfoCard>
    </PageContainer>
  );
}
