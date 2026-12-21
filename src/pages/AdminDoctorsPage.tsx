import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  LogIn,
  ShieldCheck,
  ShieldOff,
  X,
  XCircle,
} from "lucide-react";
import { MfaGate } from "@/src/components/security/MfaGate";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { PageContainer } from "@/src/components/ui/page-container";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { DoctorRow } from "@/src/types/database";

function logSupabaseError(
  context: string,
  error: { code?: string; message?: string; details?: string; hint?: string }
) {
  if (import.meta.env.DEV) {
    console.error(`[AdminDoctorsPage] ${context}`, {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });
  }
}

export function AdminDoctorsPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();

  const isSuperAdmin = profile?.role === "super_admin";

  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Required rejection reason per doctor card + confirmation
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFieldError, setRejectFieldError] = useState<string | null>(null);
  const [confirmRejectDoc, setConfirmRejectDoc] = useState<DoctorRow | null>(null);
  const [confirmSuspendDoc, setConfirmSuspendDoc] = useState<DoctorRow | null>(null);

  // 60-second signed credential preview modal
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadDoctors = useCallback(async () => {
    if (!supabase || !user || !isSuperAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from("doctors")
        .select("*, hospitals:hospital_id(name, city)")
        .order("created_at", { ascending: false });

      if (error) {
        logSupabaseError("loadDoctors", error);
        setErrorMsg(t.admin.errorLoadDoctors);
        return;
      }

      setDoctors((data as DoctorRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, [user, isSuperAdmin, t.admin.errorLoadDoctors]);

  useEffect(() => {
    if (isConfigured && user && isSuperAdmin) {
      void loadDoctors();
    }
  }, [isConfigured, user, isSuperAdmin, loadDoctors]);

  const openCredentialPreview = async (label: string, path: string | null) => {
    if (!supabase || !path) return;
    setPreviewTitle(label);
    setPreviewUrl(null);
    setPreviewLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.storage
        .from("credentials")
        .createSignedUrl(path, 60);

      if (error || !data?.signedUrl) {
        setPreviewTitle(null);
        setErrorMsg(t.records.fileLoadError);
        return;
      }
      setPreviewUrl(data.signedUrl);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleApprove = async (doc: DoctorRow) => {
    if (!supabase || !isSuperAdmin) return;
    setBusyId(doc.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase.rpc("approve_doctor_application", {
        target_doctor_id: doc.id,
      });

      if (error) {
        logSupabaseError("handleApprove", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      showToast(`${doc.display_name} — ${t.admin.approveButton}`, "success");
      await loadDoctors();
    } finally {
      setBusyId(null);
    }
  };

  const requestRejectSubmit = (doc: DoctorRow) => {
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setRejectFieldError(t.admin.rejectReasonRequired);
      return;
    }
    setRejectFieldError(null);
    setConfirmRejectDoc(doc);
  };

  const handleRejectConfirmed = async () => {
    if (!supabase || !isSuperAdmin || !confirmRejectDoc) return;
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setConfirmRejectDoc(null);
      setRejectFieldError(t.admin.rejectReasonRequired);
      return;
    }

    const doc = confirmRejectDoc;
    setBusyId(doc.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase.rpc("reject_doctor_application", {
        target_doctor_id: doc.id,
        reason: clean,
      });

      if (error) {
        logSupabaseError("handleRejectConfirmed", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      setRejectingId(null);
      setRejectReason("");
      setRejectFieldError(null);
      setConfirmRejectDoc(null);
      showToast(`${doc.display_name} — ${t.admin.rejectButton}`, "info");
      await loadDoctors();
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspendConfirmed = async () => {
    if (!supabase || !user || !isSuperAdmin || !confirmSuspendDoc) return;
    const doc = confirmSuspendDoc;
    setBusyId(doc.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase
        .from("doctors")
        .update({ status: "suspended" })
        .eq("id", doc.id);

      if (error) {
        logSupabaseError("handleSuspendConfirmed", error);
        setErrorMsg(t.admin.errorAction);
        showToast(t.admin.errorAction, "error");
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: "doctor_suspended",
        details: { doctor_id: doc.id },
      });

      setConfirmSuspendDoc(null);
      showToast(`${doc.display_name} — ${t.admin.suspendButton}`, "info");
      await loadDoctors();
    } finally {
      setBusyId(null);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
          {t.admin.doctorQueueLink}
        </h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loading) {
    return (
      <PageContainer>
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<ShieldCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=hospital">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!isSuperAdmin) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<ShieldCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <BigButton asChild variant="outline">
              <Link to="/admin">
                <ArrowLeft aria-hidden="true" />
                <span>{t.admin.title}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const pendingDoctors = doctors.filter((d) => d.status === "pending");
  const reviewedDoctors = doctors.filter((d) => d.status !== "pending");

  return (
    <MfaGate>
      <PageContainer className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.admin.doctorQueueLink}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">{t.admin.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <BigButton asChild variant="outline">
            <Link to="/admin/hospital-applications">
              <ArrowLeft aria-hidden="true" />
              <span>{t.nav.hospitalApplications}</span>
            </Link>
          </BigButton>
          <BigButton asChild variant="outline">
            <Link to="/admin">
              <ArrowLeft aria-hidden="true" />
              <span>{t.admin.title}</span>
            </Link>
          </BigButton>
        </div>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {/* Pending queue */}
      <section className="space-y-4 min-w-0">
        <h2 className="text-[1.35rem] sm:text-[1.5rem] font-bold text-[#0B2E22] break-words">
          {t.admin.pendingDoctorsTitle} ({pendingDoctors.length})
        </h2>

        {pendingDoctors.length === 0 ? (
          <Card>
            <CardContent className="p-6 flex items-center gap-3 text-[1rem] text-[#1B4838]">
              <ShieldCheck
                className="size-6 shrink-0 text-[#17724B]"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">{t.admin.pendingDoctorsEmpty}</span>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {pendingDoctors.map((doc, index) => (
              <Card key={doc.id} className="border-2 border-[#17724B]">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                      {doc.display_name}
                    </h3>
                    <p className="text-[1rem] text-[#1B4838] break-words">
                      {doc.specialty} · {doc.registration_no} ({doc.council})
                    </p>
                    <p className="text-[0.95rem] text-[#1B4838] break-words">
                      {[doc.hospitals?.name, doc.official_email, doc.phone]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  {/* Private credential 60s document links */}
                  <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                    {doc.id_document_path && (
                      <BigButton
                        type="button"
                        variant="outline"
                        onClick={() =>
                          void openCredentialPreview(
                            `${doc.display_name} — ${t.admin.viewIdDoc}`,
                            doc.id_document_path
                          )
                        }
                      >
                        <ExternalLink aria-hidden="true" />
                        <span>{t.admin.viewIdDoc}</span>
                      </BigButton>
                    )}
                    {doc.certificate_path && (
                      <BigButton
                        type="button"
                        variant="outline"
                        onClick={() =>
                          void openCredentialPreview(
                            `${doc.display_name} — ${t.admin.viewCertificate}`,
                            doc.certificate_path
                          )
                        }
                      >
                        <FileText aria-hidden="true" />
                        <span>{t.admin.viewCertificate}</span>
                      </BigButton>
                    )}
                  </div>

                  {rejectingId === doc.id ? (
                    <div className="rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 sm:p-5 space-y-4">
                      <FormField
                        id={`reject-reason-${doc.id}`}
                        label={t.admin.rejectReasonLabel}
                        required
                        error={rejectFieldError}
                      >
                        <Input
                          id={`reject-reason-${doc.id}`}
                          value={rejectReason}
                          onChange={(e) => {
                            setRejectReason(e.target.value);
                            setRejectFieldError(null);
                          }}
                          placeholder={t.admin.rejectReasonPlaceholder}
                        />
                      </FormField>
                      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                        <BigButton
                          type="button"
                          variant="coral"
                          disabled={busyId === doc.id}
                          onClick={() => requestRejectSubmit(doc)}
                        >
                          <XCircle aria-hidden="true" />
                          <span>{t.admin.rejectButton}</span>
                        </BigButton>
                        <BigButton
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason("");
                            setRejectFieldError(null);
                          }}
                        >
                          <X aria-hidden="true" />
                          <span>{t.common.cancel}</span>
                        </BigButton>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                      <BigButton
                        type="button"
                        variant={index === 0 ? "default" : "outline"}
                        disabled={busyId === doc.id}
                        onClick={() => void handleApprove(doc)}
                      >
                        <ShieldCheck aria-hidden="true" />
                        <span>{t.admin.approveButton}</span>
                      </BigButton>
                      <BigButton
                        type="button"
                        variant="outline"
                        disabled={busyId === doc.id}
                        onClick={() => {
                          setRejectingId(doc.id);
                          setRejectReason("");
                          setRejectFieldError(null);
                        }}
                      >
                        <XCircle aria-hidden="true" />
                        <span>{t.admin.rejectButton}</span>
                      </BigButton>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Reviewed doctors */}
      <section className="space-y-4 min-w-0">
        <h2 className="text-[1.35rem] sm:text-[1.5rem] font-bold text-[#0B2E22] break-words">
          {t.admin.verifiedDoctorsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviewedDoctors.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[1.1rem] font-bold text-[#0B2E22] break-words">
                      {doc.display_name}
                    </h3>
                    <span className="rounded-lg bg-[#D5EDE0] px-2.5 py-1 text-[0.85rem] font-bold text-[#0B2E22]">
                      {doc.status}
                    </span>
                  </div>
                  <p className="text-[0.95rem] text-[#1B4838] break-words">
                    {doc.specialty} · {doc.registration_no}
                  </p>
                  {doc.rejection_reason && (
                    <p className="text-[0.95rem] font-semibold text-[#B5301B] break-words">
                      {t.doctor.rejectedReasonLabel}: {doc.rejection_reason}
                    </p>
                  )}
                </div>

                <div>
                  {doc.status === "verified" ? (
                    <BigButton
                      type="button"
                      variant="outline"
                      disabled={busyId === doc.id}
                      onClick={() => setConfirmSuspendDoc(doc)}
                    >
                      <ShieldOff aria-hidden="true" />
                      <span>{t.admin.suspendButton}</span>
                    </BigButton>
                  ) : (
                    <BigButton
                      type="button"
                      variant="outline"
                      disabled={busyId === doc.id}
                      onClick={() => void handleApprove(doc)}
                    >
                      <ShieldCheck aria-hidden="true" />
                      <span>{t.admin.approveButton}</span>
                    </BigButton>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Confirm Reject Doctor Dialog */}
      <ConfirmDialog
        open={Boolean(confirmRejectDoc)}
        description={t.confirmDialog.rejectApplicationBody.replace(
          "{name}",
          confirmRejectDoc?.display_name || "Doctor"
        )}
        confirmLabel={t.admin.rejectButton}
        cancelLabel={t.common.cancel}
        busy={busyId === confirmRejectDoc?.id}
        onConfirm={() => void handleRejectConfirmed()}
        onCancel={() => setConfirmRejectDoc(null)}
      />

      {/* Confirm Suspend Doctor Dialog */}
      <ConfirmDialog
        open={Boolean(confirmSuspendDoc)}
        description={t.confirmDialog.suspendDoctorBody.replace(
          "{name}",
          confirmSuspendDoc?.display_name || "Doctor"
        )}
        confirmLabel={t.admin.suspendButton}
        cancelLabel={t.common.cancel}
        busy={busyId === confirmSuspendDoc?.id}
        onConfirm={() => void handleSuspendConfirmed()}
        onCancel={() => setConfirmSuspendDoc(null)}
      />

      {/* 60-second signed credential modal */}
      {previewTitle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cred-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E22]/70 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#5C9D7B] bg-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D5EDE0] bg-[#E3F2EA] px-5 py-4">
              <h2
                id="cred-preview-title"
                className="min-w-0 flex-1 break-words text-[1.1rem] font-bold text-[#0B2E22]"
              >
                {previewTitle}
              </h2>
              <BigButton
                type="button"
                variant="outline"
                fullWidthMobile={false}
                onClick={() => {
                  setPreviewTitle(null);
                  setPreviewUrl(null);
                }}
              >
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </BigButton>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-white">
              {previewLoading ? (
                <div className="py-12 text-center text-[1rem] text-[#1B4838]">
                  {t.records.loadingFile}
                </div>
              ) : previewUrl ? (
                previewUrl.toLowerCase().includes(".pdf") ? (
                  <iframe
                    src={previewUrl}
                    title={previewTitle}
                    className="h-[65vh] w-full rounded-xl border-2 border-[#B8DEC9]"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={previewTitle}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[65vh] max-w-full w-auto rounded-xl object-contain"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
      </PageContainer>
    </MfaGate>
  );
}
