import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  LogIn,
  ShieldCheck,
  ShieldOff,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { EmptyState } from "@/src/components/ui/empty-state";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { supabase } from "@/src/lib/supabase";
import type { DoctorRow } from "@/src/types/database";

export function AdminDoctorsPage() {
  const { t } = useTranslation();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();

  const isSuperAdmin = profile?.role === "super_admin";

  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Required rejection reason per doctor card
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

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
        setErrorMsg(t.share.errorLoad);
        return;
      }

      setDoctors((data as DoctorRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, [user, isSuperAdmin, t.share.errorLoad]);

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
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("approve_doctor_application", {
        target_doctor_id: doc.id,
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      setFeedback(`${doc.display_name} — ${t.admin.approveButton}`);
      await loadDoctors();
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (doc: DoctorRow) => {
    if (!supabase || !isSuperAdmin) return;
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setErrorMsg(t.admin.rejectReasonRequired);
      return;
    }

    setBusyId(doc.id);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("reject_doctor_application", {
        target_doctor_id: doc.id,
        reason: clean,
      });

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      setRejectingId(null);
      setRejectReason("");
      setFeedback(`${doc.display_name} — ${t.admin.rejectButton}`);
      await loadDoctors();
    } finally {
      setBusyId(null);
    }
  };

  const handleSuspend = async (doc: DoctorRow) => {
    if (!supabase || !user || !isSuperAdmin) return;
    setBusyId(doc.id);
    setErrorMsg(null);
    try {
      const { error } = await supabase
        .from("doctors")
        .update({ status: "suspended" })
        .eq("id", doc.id);

      if (error) {
        setErrorMsg(t.share.errorAction);
        return;
      }

      await supabase.from("audit_logs").insert({
        user_id: user.id,
        action: "doctor_suspended",
        details: { doctor_id: doc.id },
      });

      await loadDoctors();
    } finally {
      setBusyId(null);
    }
  };

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">
          {t.admin.doctorQueueLink}
        </h1>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">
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
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<ShieldCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <Button asChild size="lg">
              <Link to="/login">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<ShieldCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <Button asChild size="lg" variant="outline">
              <Link to="/admin">
                <ArrowLeft aria-hidden="true" />
                <span>{t.admin.title}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const pendingDoctors = doctors.filter((d) => d.status === "pending");
  const reviewedDoctors = doctors.filter((d) => d.status !== "pending");

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-[#0F3D2E]">
            {t.admin.doctorQueueLink}
          </h1>
          <p className="text-lg text-[#2A5C4A]">{t.admin.subtitle}</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">
            <ArrowLeft aria-hidden="true" />
            <span>{t.admin.title}</span>
          </Link>
        </Button>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]"
        >
          <CheckCircle2 className="size-5 shrink-0 text-[#1F8A5B]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Pending queue */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-[#0F3D2E]">
          {t.admin.pendingDoctorsTitle} ({pendingDoctors.length})
        </h2>

        {pendingDoctors.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-base text-[#2A5C4A]">
              {t.admin.pendingDoctorsEmpty}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {pendingDoctors.map((doc) => (
              <Card key={doc.id} className="border-2 border-[#1F8A5B]">
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold text-[#0F3D2E]">
                        {doc.display_name}
                      </h3>
                      <p className="text-base text-[#2A5C4A]">
                        {doc.specialty} · {doc.registration_no} ({doc.council})
                      </p>
                      <p className="text-sm text-[#2A5C4A]">
                        {[
                          doc.hospitals?.name,
                          doc.official_email,
                          doc.phone,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>

                  {/* Private credential 60s document links */}
                  <div className="flex flex-wrap gap-3">
                    {doc.id_document_path && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          void openCredentialPreview(
                            `${doc.display_name} — ${t.admin.viewIdDoc}`,
                            doc.id_document_path
                          )
                        }
                      >
                        <ExternalLink aria-hidden="true" />
                        <span>{t.admin.viewIdDoc}</span>
                      </Button>
                    )}
                    {doc.certificate_path && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          void openCredentialPreview(
                            `${doc.display_name} — ${t.admin.viewCertificate}`,
                            doc.certificate_path
                          )
                        }
                      >
                        <FileText aria-hidden="true" />
                        <span>{t.admin.viewCertificate}</span>
                      </Button>
                    )}
                  </div>

                  {rejectingId === doc.id ? (
                    <div className="rounded-xl border border-[#C23B22] bg-[#FDECE8] p-4 space-y-3">
                      <Label htmlFor={`reject-reason-${doc.id}`}>
                        {t.admin.rejectReasonLabel}
                      </Label>
                      <Input
                        id={`reject-reason-${doc.id}`}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder={t.admin.rejectReasonPlaceholder}
                      />
                      <div className="flex flex-wrap gap-3">
                        <Button
                          type="button"
                          variant="coral"
                          disabled={busyId === doc.id}
                          onClick={() => void handleRejectSubmit(doc)}
                        >
                          <XCircle aria-hidden="true" />
                          <span>{t.admin.rejectButton}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setRejectingId(null);
                            setRejectReason("");
                          }}
                        >
                          <span>{t.common.cancel}</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-3 pt-1">
                      <Button
                        type="button"
                        size="lg"
                        disabled={busyId === doc.id}
                        onClick={() => void handleApprove(doc)}
                      >
                        <ShieldCheck aria-hidden="true" />
                        <span>{t.admin.approveButton}</span>
                      </Button>
                      <Button
                        type="button"
                        size="lg"
                        variant="outline"
                        disabled={busyId === doc.id}
                        onClick={() => {
                          setRejectingId(doc.id);
                          setRejectReason("");
                        }}
                      >
                        <XCircle aria-hidden="true" />
                        <span>{t.admin.rejectButton}</span>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Reviewed doctors */}
      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-[#0F3D2E]">
          {t.admin.verifiedDoctorsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviewedDoctors.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="p-5 flex flex-col justify-between gap-3 h-full">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#0F3D2E]">
                      {doc.display_name}
                    </h3>
                    <span className="rounded-lg bg-[#CFEBDD] px-2.5 py-1 text-xs font-semibold text-[#0F3D2E]">
                      {doc.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#2A5C4A]">
                    {doc.specialty} · {doc.registration_no}
                  </p>
                  {doc.rejection_reason && (
                    <p className="text-sm text-[#C23B22]">
                      {t.doctor.rejectedReasonLabel}: {doc.rejection_reason}
                    </p>
                  )}
                </div>

                <div>
                  {doc.status === "verified" ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyId === doc.id}
                      onClick={() => void handleSuspend(doc)}
                    >
                      <ShieldOff aria-hidden="true" />
                      <span>{t.admin.suspendButton}</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => void handleApprove(doc)}
                    >
                      <ShieldCheck aria-hidden="true" />
                      <span>{t.admin.approveButton}</span>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 60-second signed credential modal */}
      {previewTitle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cred-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F3D2E]/65 p-4"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#B8DEC9] bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-[#B8DEC9] bg-[#EAF6EF] px-5 py-4">
              <h2
                id="cred-preview-title"
                className="truncate text-lg font-bold text-[#0F3D2E]"
              >
                {previewTitle}
              </h2>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPreviewTitle(null);
                  setPreviewUrl(null);
                }}
              >
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-5 bg-white">
              {previewLoading ? (
                <div className="py-12 text-center text-lg text-[#2A5C4A]">
                  {t.records.loadingFile}
                </div>
              ) : previewUrl ? (
                previewUrl.toLowerCase().includes(".pdf") ? (
                  <iframe
                    src={previewUrl}
                    title={previewTitle}
                    className="h-[65vh] w-full rounded-xl border border-[#B8DEC9]"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={previewTitle}
                    referrerPolicy="no-referrer"
                    className="mx-auto max-h-[65vh] w-auto rounded-xl object-contain"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
