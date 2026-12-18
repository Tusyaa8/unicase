import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  ClipboardCheck,
  FileText,
  LogIn,
  ShieldCheck,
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
import {
  approveHospitalApplicationRpc,
  fetchAllHospitalApplications,
  rejectHospitalApplicationRpc,
} from "@/src/lib/hospital-applications";
import { supabase } from "@/src/lib/supabase";
import type { HospitalApplicationRow } from "@/src/types/database";

export function AdminHospitalApplicationsPage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { isConfigured, user, profile, loading: authLoading } = useAuth();

  const isSuperAdmin = profile?.role === "super_admin";
  const sa = t.pages.superAdminHospitals;

  const [applications, setApplications] = useState<HospitalApplicationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Required rejection reason per card + ConfirmDialog
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFieldError, setRejectFieldError] = useState<string | null>(null);
  const [confirmRejectApp, setConfirmRejectApp] =
    useState<HospitalApplicationRow | null>(null);

  // 60s signed registration document preview modal
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadApplications = useCallback(async () => {
    if (!supabase || !user || !isSuperAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const rows = await fetchAllHospitalApplications();
      setApplications(rows);
    } catch {
      setErrorMsg(t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [user, isSuperAdmin, t.share.errorLoad]);

  useEffect(() => {
    if (isConfigured && user && isSuperAdmin) {
      void loadApplications();
    }
  }, [isConfigured, user, isSuperAdmin, loadApplications]);

  const openDocumentPreview = async (label: string, path: string) => {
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

  const getHospitalDisplayName = (app: HospitalApplicationRow) =>
    app.hospitals?.name || app.new_hospital_name || "Hospital";

  const handleApprove = async (app: HospitalApplicationRow) => {
    if (!isSuperAdmin) return;
    setBusyId(app.id);
    setErrorMsg(null);
    try {
      await approveHospitalApplicationRpc(app.id);
      showToast(`${getHospitalDisplayName(app)} — ${sa.approvedToast}`, "success");
      await loadApplications();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setBusyId(null);
    }
  };

  const requestRejectSubmit = (app: HospitalApplicationRow) => {
    if (rejectReason.trim().length < 3) {
      setRejectFieldError(sa.rejectReasonRequired);
      return;
    }
    setRejectFieldError(null);
    setConfirmRejectApp(app);
  };

  const handleRejectConfirmed = async () => {
    if (!isSuperAdmin || !confirmRejectApp) return;
    const clean = rejectReason.trim();
    if (clean.length < 3) {
      setConfirmRejectApp(null);
      setRejectFieldError(sa.rejectReasonRequired);
      return;
    }

    const app = confirmRejectApp;
    setBusyId(app.id);
    setErrorMsg(null);
    try {
      await rejectHospitalApplicationRpc(app.id, clean);
      setRejectingId(null);
      setRejectReason("");
      setRejectFieldError(null);
      setConfirmRejectApp(null);
      showToast(`${getHospitalDisplayName(app)} — ${sa.rejectedToast}`, "info");
      await loadApplications();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setBusyId(null);
    }
  };

  if (!isConfigured) {
    return (
      <PageContainer>
        <h1 className="font-bold text-[#0B2E22] break-words">{sa.title}</h1>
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
          icon={
            <ClipboardCheck className="size-8 text-[#17724B]" aria-hidden="true" />
          }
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
          icon={
            <ClipboardCheck className="size-8 text-[#17724B]" aria-hidden="true" />
          }
          title={t.admin.notAdminTitle}
          description={t.admin.notAdminBody}
          action={
            <BigButton asChild variant="outline">
              <Link to="/">
                <ArrowLeft aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const pendingApps = applications.filter((a) => a.status === "pending");
  const reviewedApps = applications.filter((a) => a.status !== "pending");

  return (
    <MfaGate>
      <PageContainer className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="font-bold text-[#0B2E22] break-words">{sa.title}</h1>
            <p className="text-[1rem] text-[#1B4838] break-words">
              {sa.subtitle}
            </p>
          </div>
          <BigButton asChild variant="outline">
            <Link to="/admin/doctors">
              <ShieldCheck aria-hidden="true" />
              <span>{sa.primaryCta}</span>
            </Link>
          </BigButton>
        </div>

        {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

        {/* Pending Queue */}
        <section className="space-y-4 min-w-0">
          <h2 className="font-bold text-[#0B2E22] break-words">
            {sa.pendingTitle} ({pendingApps.length})
          </h2>

          {pendingApps.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-[1rem] text-[#1B4838]">
                {sa.pendingEmpty}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-5">
              {pendingApps.map((app) => {
                const isRejectOpen = rejectingId === app.id;
                const hospitalTitle = getHospitalDisplayName(app);
                const isListed = Boolean(app.hospital_id);
                const isSelfApp = app.applicant_user_id === user.id;

                return (
                  <Card key={app.id} className="border-2 border-[#75B293]">
                    <CardContent className="p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 min-w-0">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Building2
                              className="size-5 text-[#17724B] shrink-0"
                              aria-hidden="true"
                            />
                            <h3 className="text-[1.2rem] font-bold text-[#0B2E22] break-words">
                              {hospitalTitle}
                            </h3>
                          </div>
                          <p className="text-[0.95rem] text-[#1B4838] break-words">
                            {sa.cityLabel}: {app.city} · {sa.regNoLabel}:{" "}
                            {app.registration_no}
                          </p>
                        </div>

                        <span className="rounded-xl bg-[#D5EDE0] px-3.5 py-2 text-[0.9rem] font-semibold text-[#0B2E22] shrink-0">
                          {isListed ? sa.listedHospitalBadge : sa.newHospitalBadge}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[0.95rem] text-[#1B4838]">
                        <p className="break-words">
                          <span className="font-semibold text-[#0B2E22]">
                            {sa.contactPersonLabel}:{" "}
                          </span>
                          {app.contact_person}
                        </p>
                        <p className="break-words">
                          <span className="font-semibold text-[#0B2E22]">
                            {sa.contactPhoneLabel}:{" "}
                          </span>
                          {app.contact_phone}
                        </p>
                        <p className="sm:col-span-2 break-words">
                          <span className="font-semibold text-[#0B2E22]">
                            {sa.contactEmailLabel}:{" "}
                          </span>
                          {app.contact_email}
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                        <BigButton
                          type="button"
                          variant="outline"
                          onClick={() =>
                            void openDocumentPreview(
                              `${hospitalTitle} — ${sa.viewDocumentButton}`,
                              app.document_path
                            )
                          }
                        >
                          <FileText aria-hidden="true" />
                          <span>{sa.viewDocumentButton}</span>
                        </BigButton>
                      </div>

                      <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2 border-t-2 border-[#D5EDE0]">
                        <BigButton
                          type="button"
                          variant="default"
                          disabled={busyId === app.id || isSelfApp}
                          onClick={() => void handleApprove(app)}
                        >
                          <ShieldCheck aria-hidden="true" />
                          <span>{sa.approveButton}</span>
                        </BigButton>

                        <BigButton
                          type="button"
                          variant="outline"
                          disabled={busyId === app.id || isSelfApp}
                          onClick={() => {
                            if (isRejectOpen) {
                              setRejectingId(null);
                              setRejectReason("");
                              setRejectFieldError(null);
                            } else {
                              setRejectingId(app.id);
                              setRejectReason("");
                              setRejectFieldError(null);
                            }
                          }}
                        >
                          <XCircle aria-hidden="true" />
                          <span>
                            {isRejectOpen ? t.common.cancel : sa.rejectButton}
                          </span>
                        </BigButton>
                      </div>

                      {isRejectOpen && (
                        <div className="rounded-xl border-2 border-[#B42318] bg-[#FEF3F2] p-5 space-y-4">
                          <FormField
                            id={`reject-hosp-${app.id}`}
                            label={sa.rejectReasonLabel}
                            required
                            error={rejectFieldError}
                          >
                            <Input
                              id={`reject-hosp-${app.id}`}
                              value={rejectReason}
                              onChange={(e) => {
                                setRejectReason(e.target.value);
                                setRejectFieldError(null);
                              }}
                              placeholder={sa.rejectReasonPlaceholder}
                              required
                            />
                          </FormField>

                          <BigButton
                            type="button"
                            variant="coral"
                            disabled={busyId === app.id}
                            onClick={() => requestRejectSubmit(app)}
                          >
                            <XCircle aria-hidden="true" />
                            <span>{sa.confirmRejectButton}</span>
                          </BigButton>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Reviewed History */}
        <section className="space-y-4 min-w-0">
          <h2 className="font-bold text-[#0B2E22] break-words">
            {sa.reviewedTitle} ({reviewedApps.length})
          </h2>

          {reviewedApps.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-[1rem] text-[#1B4838]">
                {sa.reviewedEmpty}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reviewedApps.map((app) => {
                const hospitalTitle = getHospitalDisplayName(app);
                const statusLabel =
                  app.status === "approved" ? sa.statusApproved : sa.statusRejected;

                return (
                  <Card key={app.id}>
                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[1.05rem] font-bold text-[#0B2E22] break-words">
                          {hospitalTitle}
                        </p>
                        <p className="text-[0.95rem] text-[#1B4838] break-words">
                          {app.city} · {app.registration_no} · {app.contact_person}
                        </p>
                        {app.rejection_reason && (
                          <p className="text-[0.95rem] font-medium text-[#B42318] break-words">
                            {app.rejection_reason}
                          </p>
                        )}
                      </div>

                      <span
                        className={`rounded-xl px-3.5 py-2 text-[0.9rem] font-semibold shrink-0 ${
                          app.status === "approved"
                            ? "bg-[#D5EDE0] text-[#0B2E22]"
                            : "bg-[#FEE4E2] text-[#7A271A]"
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Confirm Reject Dialog */}
        <ConfirmDialog
          open={Boolean(confirmRejectApp)}
          title={sa.confirmRejectTitle}
          description={sa.confirmRejectBody.replace(
            "{name}",
            confirmRejectApp ? getHospitalDisplayName(confirmRejectApp) : "Hospital"
          )}
          confirmLabel={sa.confirmRejectButton}
          cancelLabel={t.common.cancel}
          busy={busyId === confirmRejectApp?.id}
          onConfirm={() => void handleRejectConfirmed()}
          onCancel={() => setConfirmRejectApp(null)}
        />

        {/* 60-Second Signed Document Viewer Modal */}
        {previewTitle && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="hosp-doc-preview-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2E22]/70 p-4"
          >
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-[#5C9D7B] bg-white shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#D5EDE0] bg-[#E3F2EA] px-5 py-4">
                <h2
                  id="hosp-doc-preview-title"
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
