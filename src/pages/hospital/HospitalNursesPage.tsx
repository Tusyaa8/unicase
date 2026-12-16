import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardPlus,
  ExternalLink,
  FileText,
  UserMinus,
  X,
  XCircle,
} from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { EmptyState } from "@/src/components/ui/empty-state";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { PageContainer } from "@/src/components/ui/page-container";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  approveHospitalNurseRequestRpc,
  fetchHospitalNurseRequests,
  fetchHospitalNurses,
  rejectHospitalNurseRequestRpc,
  removeHospitalNurseRpc,
} from "@/src/lib/hospital-memberships";
import { supabase } from "@/src/lib/supabase";
import type { HospitalNurseItem } from "@/src/types/database";
import { HospitalAdminShell } from "./HospitalAdminShell";

function NursesContent() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { user, profile } = useAuth();
  const hp = t.pages.hospitalPortal;

  const [pendingNurses, setPendingNurses] = useState<HospitalNurseItem[]>([]);
  const [activeNurses, setActiveNurses] = useState<HospitalNurseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reject / remove reason state
  const [actionId, setActionId] = useState<string | null>(null);
  const [actionMode, setActionMode] = useState<"reject" | "remove" | null>(null);
  const [reasonText, setReasonText] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<HospitalNurseItem | null>(
    null
  );

  // 60s signed credential preview modal
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadNurses = useCallback(async () => {
    if (!user || profile?.role !== "hospital_admin") return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [reqs, active] = await Promise.all([
        fetchHospitalNurseRequests(),
        fetchHospitalNurses(),
      ]);
      setPendingNurses(reqs);
      setActiveNurses(active);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [user, profile?.role, t.share.errorLoad]);

  useEffect(() => {
    void loadNurses();
  }, [loadNurses]);

  const openDocumentPreview = async (label: string, path?: string | null) => {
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

  const handleApprove = async (nurse: HospitalNurseItem) => {
    setBusyId(nurse.id);
    setErrorMsg(null);
    try {
      await approveHospitalNurseRequestRpc(nurse.id);
      showToast(`${nurse.full_name} — ${hp.nurseApprovedToast}`, "success");
      await loadNurses();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenConfirm = (
    nurse: HospitalNurseItem,
    mode: "reject" | "remove"
  ) => {
    if (reasonText.trim().length < 3) {
      setReasonError(
        mode === "reject" ? hp.rejectReasonRequired : hp.removeReasonRequired
      );
      return;
    }
    setReasonError(null);
    setActionMode(mode);
    setConfirmTarget(nurse);
  };

  const handleConfirmedAction = async () => {
    if (!confirmTarget || !actionMode) return;
    const clean = reasonText.trim();
    if (clean.length < 3) {
      setConfirmTarget(null);
      setReasonError(
        actionMode === "reject" ? hp.rejectReasonRequired : hp.removeReasonRequired
      );
      return;
    }

    const nurse = confirmTarget;
    setBusyId(nurse.id);
    setErrorMsg(null);
    try {
      if (actionMode === "reject") {
        await rejectHospitalNurseRequestRpc(nurse.id, clean);
        showToast(`${nurse.full_name} — ${hp.nurseRejectedToast}`, "info");
      } else {
        await removeHospitalNurseRpc(nurse.id, clean);
        showToast(`${nurse.full_name} — ${hp.nurseRemovedToast}`, "info");
      }
      setActionId(null);
      setActionMode(null);
      setReasonText("");
      setReasonError(null);
      setConfirmTarget(null);
      await loadNurses();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageContainer className="space-y-8">
      <div className="space-y-3 min-w-0">
        <BigButton asChild variant="outline">
          <Link to="/hospital">
            <ArrowLeft aria-hidden="true" />
            <span>{hp.backToDashboard}</span>
          </Link>
        </BigButton>

        <div className="space-y-1">
          <h1 className="font-semibold text-[#0B2E22] break-words">
            {hp.nursesTitle}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">
            {hp.nursesSubtitle}
          </p>
        </div>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Pending Nurse Requests */}
          <section className="space-y-4 min-w-0">
            <h2 className="text-[1.35rem] font-semibold text-[#0B2E22] break-words">
              {hp.pendingNursesHeading}
            </h2>
            {pendingNurses.length === 0 ? (
              <EmptyState
                icon={
                  <ClipboardPlus
                    className="size-8 text-[#17724B]"
                    aria-hidden="true"
                  />
                }
                title={hp.pendingNursesEmpty}
                description={hp.nursesSubtitle}
              />
            ) : (
              <div className="space-y-4 min-w-0">
                {pendingNurses.map((nurse) => {
                  const isRejectOpen =
                    actionId === nurse.id && actionMode === "reject";
                  const isBusy = busyId === nurse.id;

                  return (
                    <Card
                      key={nurse.id}
                      className="border-2 border-[#75B293] bg-white"
                    >
                      <CardContent className="p-6 space-y-4 min-w-0">
                        <div className="space-y-1 min-w-0">
                          <h3 className="text-[1.2rem] font-semibold text-[#0B2E22] break-words">
                            {nurse.full_name}
                          </h3>
                          {nurse.registration_no && (
                            <p className="text-[1rem] text-[#1B4838] break-words">
                              <span className="font-medium text-[#0B2E22]">
                                {hp.regNoLabel}:
                              </span>{" "}
                              {nurse.registration_no}
                            </p>
                          )}
                          {(nurse.official_email || nurse.phone) && (
                            <p className="text-[0.95rem] text-[#1B4838] break-words">
                              {[nurse.official_email, nurse.phone]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>

                        {(nurse.id_document_path || nurse.certificate_path) && (
                          <div className="flex flex-wrap gap-3">
                            {nurse.id_document_path && (
                              <BigButton
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  void openDocumentPreview(
                                    `${nurse.full_name} — ${hp.viewIdButton}`,
                                    nurse.id_document_path
                                  )
                                }
                              >
                                <FileText aria-hidden="true" />
                                <span>{hp.viewIdButton}</span>
                              </BigButton>
                            )}
                            {nurse.certificate_path && (
                              <BigButton
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  void openDocumentPreview(
                                    `${nurse.full_name} — ${hp.viewCertButton}`,
                                    nurse.certificate_path
                                  )
                                }
                              >
                                <FileText aria-hidden="true" />
                                <span>{hp.viewCertButton}</span>
                              </BigButton>
                            )}
                          </div>
                        )}

                        {!isRejectOpen ? (
                          <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                            <BigButton
                              type="button"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => void handleApprove(nurse)}
                              className="border-[#17724B] text-[#0B2E22]"
                            >
                              <CheckCircle2 aria-hidden="true" />
                              <span>{hp.approveButton}</span>
                            </BigButton>
                            <BigButton
                              type="button"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => {
                                setActionId(nurse.id);
                                setActionMode("reject");
                                setReasonText("");
                                setReasonError(null);
                              }}
                              className="border-[#B5301B] text-[#B5301B] hover:bg-[#FDF1EE]"
                            >
                              <XCircle aria-hidden="true" />
                              <span>{hp.rejectButton}</span>
                            </BigButton>
                          </div>
                        ) : (
                          <div className="space-y-4 rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 min-w-0">
                            <FormField
                              id={`reject-nurse-${nurse.id}`}
                              label={hp.rejectReasonLabel}
                              required
                              error={reasonError ?? undefined}
                            >
                              <Input
                                id={`reject-nurse-${nurse.id}`}
                                value={reasonText}
                                onChange={(e) => {
                                  setReasonText(e.target.value);
                                  setReasonError(null);
                                }}
                                placeholder={hp.rejectReasonPlaceholder}
                              />
                            </FormField>

                            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                              <BigButton
                                type="button"
                                variant="coral"
                                disabled={isBusy}
                                onClick={() =>
                                  handleOpenConfirm(nurse, "reject")
                                }
                              >
                                <XCircle aria-hidden="true" />
                                <span>{hp.confirmRejectButton}</span>
                              </BigButton>
                              <BigButton
                                type="button"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => {
                                  setActionId(null);
                                  setActionMode(null);
                                  setReasonText("");
                                  setReasonError(null);
                                }}
                              >
                                <X aria-hidden="true" />
                                <span>{t.common.cancel}</span>
                              </BigButton>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Verified Nurses */}
          <section className="space-y-4 min-w-0">
            <h2 className="text-[1.35rem] font-semibold text-[#0B2E22] break-words">
              {hp.activeNursesHeading}
            </h2>
            {activeNurses.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-[1rem] text-[#1B4838]">
                  {hp.activeNursesEmpty}
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
                {activeNurses.map((nurse) => {
                  const isRemoveOpen =
                    actionId === nurse.id && actionMode === "remove";
                  const isBusy = busyId === nurse.id;

                  return (
                    <Card
                      key={nurse.id}
                      className="border-2 border-[#75B293] bg-white"
                    >
                      <CardContent className="p-6 space-y-4 min-w-0">
                        <div className="space-y-1 min-w-0">
                          <h3 className="text-[1.15rem] font-semibold text-[#0B2E22] break-words">
                            {nurse.full_name}
                          </h3>
                          {nurse.registration_no && (
                            <p className="text-[1rem] text-[#1B4838] break-words">
                              <span className="font-medium text-[#0B2E22]">
                                {hp.regNoLabel}:
                              </span>{" "}
                              {nurse.registration_no}
                            </p>
                          )}
                          {(nurse.official_email || nurse.phone) && (
                            <p className="text-[0.95rem] text-[#1B4838] break-words">
                              {[nurse.official_email, nurse.phone]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>

                        {!isRemoveOpen ? (
                          <BigButton
                            type="button"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => {
                              setActionId(nurse.id);
                              setActionMode("remove");
                              setReasonText("");
                              setReasonError(null);
                            }}
                            className="border-[#B5301B] text-[#B5301B] hover:bg-[#FDF1EE]"
                          >
                            <UserMinus aria-hidden="true" />
                            <span>{hp.removeButton}</span>
                          </BigButton>
                        ) : (
                          <div className="space-y-4 rounded-xl border-2 border-[#B5301B] bg-[#FDF1EE] p-4 min-w-0">
                            <FormField
                              id={`remove-nurse-${nurse.id}`}
                              label={hp.removeReasonLabel}
                              required
                              error={reasonError ?? undefined}
                            >
                              <Input
                                id={`remove-nurse-${nurse.id}`}
                                value={reasonText}
                                onChange={(e) => {
                                  setReasonText(e.target.value);
                                  setReasonError(null);
                                }}
                                placeholder={hp.removeReasonPlaceholder}
                              />
                            </FormField>

                            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                              <BigButton
                                type="button"
                                variant="coral"
                                disabled={isBusy}
                                onClick={() =>
                                  handleOpenConfirm(nurse, "remove")
                                }
                              >
                                <UserMinus aria-hidden="true" />
                                <span>{hp.removeButton}</span>
                              </BigButton>
                              <BigButton
                                type="button"
                                variant="outline"
                                disabled={isBusy}
                                onClick={() => {
                                  setActionId(null);
                                  setActionMode(null);
                                  setReasonText("");
                                  setReasonError(null);
                                }}
                              >
                                <X aria-hidden="true" />
                                <span>{t.common.cancel}</span>
                              </BigButton>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Credential preview modal */}
      {previewTitle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-3xl rounded-2xl border-2 border-[#0B2E22] bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[1.1rem] font-semibold text-[#0B2E22] break-words">
                {previewTitle}
              </h3>
              <BigButton
                type="button"
                variant="outline"
                onClick={() => {
                  setPreviewTitle(null);
                  setPreviewUrl(null);
                }}
              >
                <X aria-hidden="true" />
                <span>{t.common.close}</span>
              </BigButton>
            </div>

            {previewLoading ? (
              <p className="py-10 text-center text-[1rem] text-[#1B4838]">
                {t.records.loadingFile}
              </p>
            ) : previewUrl ? (
              <div className="space-y-3">
                <iframe
                  title={previewTitle}
                  src={previewUrl}
                  className="h-[60vh] w-full rounded-xl border-2 border-[#75B293]"
                />
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[1rem] font-medium text-[#17724B] underline underline-offset-4"
                >
                  <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t.records.openInNewTab}</span>
                </a>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          actionMode === "reject"
            ? hp.confirmRejectTitle
            : hp.confirmRemoveTitle
        }
        description={(actionMode === "reject"
          ? hp.confirmRejectNurseBody
          : hp.confirmRemoveNurseBody
        ).replace("{name}", confirmTarget?.full_name ?? "")}
        confirmLabel={
          actionMode === "reject" ? hp.confirmRejectButton : hp.removeButton
        }
        cancelLabel={t.common.cancel}
        busy={Boolean(busyId)}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => void handleConfirmedAction()}
      />
    </PageContainer>
  );
}

export function HospitalNursesPage() {
  const { t } = useTranslation();
  return (
    <HospitalAdminShell title={t.pages.hospitalPortal.nursesTitle}>
      <NursesContent />
    </HospitalAdminShell>
  );
}
