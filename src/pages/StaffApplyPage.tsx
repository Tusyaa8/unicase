import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  FileUp,
  LogIn,
  ShieldCheck,
  Stethoscope,
  UserPlus,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { AllergyWarning, WaitingStatus } from "@/src/components/ui/status-banner";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  ACCEPTED_CREDENTIAL_INPUT,
  buildCredentialFilePath,
  validateCredentialFile,
} from "@/src/lib/file-validation";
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

interface StaffApplyPageProps {
  mode: "doctor" | "nurse";
}

export function StaffApplyPage({ mode }: StaffApplyPageProps) {
  const { t } = useTranslation();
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
  const [submittedOk, setSubmittedOk] = useState(false);

  const loadData = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true);
    try {
      const [hospitalsRes, existingRes] = await Promise.all([
        supabase
          .from("hospitals")
          .select("id, name, city, state, address, phone, registration_no, is_demo")
          .order("name"),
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

      if (hospitalsRes.data) {
        setHospitals(hospitalsRes.data as HospitalRow[]);
      }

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    setErrorMsg(null);

    if (
      !fullName.trim() ||
      !regNo.trim() ||
      (mode === "doctor" && !council.trim()) ||
      !hospitalId ||
      !officialEmail.trim() ||
      !phone.trim()
    ) {
      setErrorMsg(t.register.errors.fixBeforeContinuing);
      return;
    }

    if (!idFile || !certFile) {
      setErrorMsg(t.doctor.missingDocsError);
      return;
    }

    const idCheck = validateCredentialFile(idFile);
    if (!idCheck.ok) {
      setErrorMsg(
        idCheck.reason === "too_large"
          ? t.records.upload.errors.tooLarge
              .replace("{name}", idFile.name)
              .replace("{size}", idCheck.sizeMb)
          : t.records.upload.errors.unsupportedType.replace("{name}", idFile.name)
      );
      return;
    }

    const certCheck = validateCredentialFile(certFile);
    if (!certCheck.ok) {
      setErrorMsg(
        certCheck.reason === "too_large"
          ? t.records.upload.errors.tooLarge
              .replace("{name}", certFile.name)
              .replace("{size}", certCheck.sizeMb)
          : t.records.upload.errors.unsupportedType.replace(
              "{name}",
              certFile.name
            )
      );
      return;
    }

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
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{title}</h1>
          <p className="text-lg text-[#2A5C4A]">{subtitle}</p>
        </div>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <Card>
          <CardContent className="p-8 text-center text-lg text-[#2A5C4A]">
            {t.common.loading}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{title}</h1>
          <p className="text-lg text-[#2A5C4A]">{subtitle}</p>
        </div>
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.common.signInToContinueTitle}
          description={t.common.signInToContinueBody}
          action={
            <Button asChild size="lg">
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="secondary">
              <Link to="/register">
                <UserPlus aria-hidden="true" />
                <span>{t.nav.register}</span>
              </Link>
            </Button>
          }
        />
      </div>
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
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{title}</h1>
        <WaitingStatus message={t.doctor.pendingBody} />
      </div>
    );
  }

  if (currentStatus === "verified") {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{title}</h1>
        <Card className="border-2 border-[#1F8A5B]">
          <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="size-7 text-[#1F8A5B]" aria-hidden="true" />
              <p className="text-lg font-bold text-[#0F3D2E]">
                {t.mfa.verifiedSuccess}
              </p>
            </div>
            <Button asChild size="lg">
              <Link to={mode === "doctor" ? "/doctor" : "/nurse"}>
                <ShieldCheck aria-hidden="true" />
                <span>{mode === "doctor" ? t.doctor.title : t.nurse.title}</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">{title}</h1>
        <p className="text-lg text-[#2A5C4A]">{subtitle}</p>
      </div>

      {currentStatus === "rejected" && (
        <AllergyWarning
          message={`${t.doctor.rejectedTitle}${rejectionReason ? ` — ${t.doctor.rejectedReasonLabel}: ${rejectionReason}` : ""}`}
        />
      )}

      {submittedOk && <WaitingStatus message={t.doctor.pendingBody} />}

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="apply-full-name">
                  {t.doctor.displayNameLabel}
                </Label>
                <Input
                  id="apply-full-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.doctor.displayNamePlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apply-reg-no">{t.doctor.regNoLabel}</Label>
                <Input
                  id="apply-reg-no"
                  value={regNo}
                  onChange={(e) => setRegNo(e.target.value)}
                  placeholder={t.doctor.regNoPlaceholder}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {mode === "doctor" && (
                <div className="space-y-2">
                  <Label htmlFor="apply-council">{t.doctor.councilLabel}</Label>
                  <Input
                    id="apply-council"
                    value={council}
                    onChange={(e) => setCouncil(e.target.value)}
                    placeholder={t.doctor.councilPlaceholder}
                    required
                  />
                </div>
              )}

              {mode === "doctor" && (
                <div className="space-y-2">
                  <Label htmlFor="apply-specialty">
                    {t.doctor.specialtyLabel}
                  </Label>
                  <select
                    id="apply-specialty"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                  >
                    {SPECIALTY_OPTIONS.map((spec) => (
                      <option key={spec} value={spec}>
                        {spec}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="apply-hospital">{t.doctor.hospitalLabel}</Label>
                <select
                  id="apply-hospital"
                  value={hospitalId}
                  onChange={(e) => setHospitalId(e.target.value)}
                  required
                  className="flex min-h-[52px] w-full rounded-xl border border-[#B8DEC9] bg-white px-4 py-3 text-base text-[#0F3D2E]"
                >
                  <option value="">{t.doctor.selectHospitalPlaceholder}</option>
                  {hospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="apply-email">{t.doctor.officialEmailLabel}</Label>
                <Input
                  id="apply-email"
                  type="email"
                  value={officialEmail}
                  onChange={(e) => setOfficialEmail(e.target.value)}
                  placeholder={t.doctor.officialEmailPlaceholder}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apply-phone">{t.doctor.phoneLabel}</Label>
                <Input
                  id="apply-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.doctor.phonePlaceholder}
                  required
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-5 space-y-4">
              <p className="text-sm font-medium text-[#2A5C4A]">
                {t.doctor.docHelpHint}
              </p>

              <div className="space-y-2">
                <Label htmlFor="apply-id-doc">{t.doctor.idDocLabel}</Label>
                <Input
                  id="apply-id-doc"
                  type="file"
                  accept={ACCEPTED_CREDENTIAL_INPUT}
                  onChange={(e) => setIdFile(e.target.files?.[0] ?? null)}
                  required
                  className="py-2.5"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="apply-cert-doc">{t.doctor.certDocLabel}</Label>
                <Input
                  id="apply-cert-doc"
                  type="file"
                  accept={ACCEPTED_CREDENTIAL_INPUT}
                  onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
                  required
                  className="py-2.5"
                />
              </div>
            </div>

            <Button type="submit" size="lg" disabled={submitting}>
              <FileUp aria-hidden="true" />
              <span>
                {submitting
                  ? t.doctor.submittingCredentials
                  : t.doctor.submitCredentialsButton}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
