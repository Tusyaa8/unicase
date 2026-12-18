import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  PlusCircle,
  Search,
  Send,
  Stethoscope,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";
import { MfaGate } from "@/src/components/security/MfaGate";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { ConfirmDialog } from "@/src/components/ui/confirm-dialog";
import { EmptyState } from "@/src/components/ui/empty-state";
import { FormField } from "@/src/components/ui/form-field";
import { InfoCard } from "@/src/components/ui/info-card";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { PageContainer } from "@/src/components/ui/page-container";
import { WaitingStatus } from "@/src/components/ui/status-banner";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { fetchDirectory } from "@/src/lib/directory";
import {
  fetchDoctorHospitalMemberships,
  fetchOwnDoctorRow,
  leaveDoctorHospitalMembershipRpc,
  requestDoctorHospitalMembershipRpc,
} from "@/src/lib/hospital-memberships";
import { cn } from "@/src/lib/utils";
import type {
  DoctorHospitalMembershipRow,
  DoctorHospitalStatus,
  DoctorRow,
  HospitalRow,
} from "@/src/types/database";

function VerifiedDoctorHospitalsContent({
  doctorRow,
}: {
  doctorRow: DoctorRow;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const dhp = t.pages.doctorHospitalsPage;

  const [memberships, setMemberships] = useState<DoctorHospitalMembershipRow[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Join another hospital form
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [showAllCities, setShowAllCities] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [selectedHospitalId, setSelectedHospitalId] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Leave confirmation
  const [confirmLeave, setConfirmLeave] =
    useState<DoctorHospitalMembershipRow | null>(null);
  const [leavingId, setLeavingId] = useState<string | null>(null);

  const loadMemberships = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const rows = await fetchDoctorHospitalMemberships();
      setMemberships(rows);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.share.errorLoad);
    } finally {
      setLoading(false);
    }
  }, [t.share.errorLoad]);

  useEffect(() => {
    void loadMemberships();
  }, [loadMemberships]);

  useEffect(() => {
    if (!showJoinForm) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingHospitals(true);
      try {
        const res = await fetchDirectory({
          city: showAllCities ? null : "coimbatore_region",
          q: searchQuery.trim() || null,
        });
        if (!cancelled) {
          setHospitals(res.hospitals);
        }
      } finally {
        if (!cancelled) setLoadingHospitals(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [showJoinForm, showAllCities, searchQuery]);

  const openOrActiveHospitalIds = useMemo(
    () =>
      new Set(
        memberships
          .filter((m) => m.status === "pending" || m.status === "active")
          .map((m) => m.hospital_id)
      ),
    [memberships]
  );

  const availableHospitals = useMemo(
    () => hospitals.filter((h) => !openOrActiveHospitalIds.has(h.id)),
    [hospitals, openOrActiveHospitalIds]
  );

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setErrorMsg(null);

    if (!selectedHospitalId) {
      setFormError(dhp.chooseHospitalError);
      return;
    }

    setSubmitting(true);
    try {
      await requestDoctorHospitalMembershipRpc(selectedHospitalId, message);
      showToast(dhp.requestSentToast, "success");
      setShowJoinForm(false);
      setSelectedHospitalId("");
      setMessage("");
      setSearchQuery("");
      await loadMemberships();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmLeave = async () => {
    if (!confirmLeave) return;
    const item = confirmLeave;
    setLeavingId(item.id);
    setErrorMsg(null);
    try {
      await leaveDoctorHospitalMembershipRpc(item.id);
      setConfirmLeave(null);
      showToast(
        dhp.leftHospitalToast.replace("{name}", item.hospital_name),
        "info"
      );
      await loadMemberships();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.share.errorAction;
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setLeavingId(null);
    }
  };

  const renderStatusBadge = (status: DoctorHospitalStatus) => {
    if (status === "active") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#17724B] bg-[#D5EDE0] px-3 py-1 text-[0.95rem] font-medium text-[#0B2E22]">
          <CheckCircle2 className="size-4 text-[#17724B]" aria-hidden="true" />
          <span>{dhp.statusApproved}</span>
        </span>
      );
    }
    if (status === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#C67E1E] bg-[#FFF4DF] px-3 py-1 text-[0.95rem] font-medium text-[#6B4004]">
          <Clock className="size-4 shrink-0" aria-hidden="true" />
          <span>{dhp.statusWaiting}</span>
        </span>
      );
    }
    if (status === "rejected") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#B5301B] bg-[#FDF1EE] px-3 py-1 text-[0.95rem] font-medium text-[#8F2816]">
          <XCircle className="size-4 shrink-0" aria-hidden="true" />
          <span>{dhp.statusNotApproved}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#75B293] bg-[#F1F8F4] px-3 py-1 text-[0.95rem] font-medium text-[#1B4838]">
        <LogOut className="size-4 shrink-0" aria-hidden="true" />
        <span>{dhp.statusRemoved}</span>
      </span>
    );
  };

  return (
    <PageContainer className="space-y-8">
      <div className="space-y-2 min-w-0">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#D5EDE0] text-[#17724B]">
            <Stethoscope className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="font-semibold text-[#0B2E22] break-words">
              {dhp.title}
            </h1>
            <p className="text-[1rem] text-[#1B4838] break-words">
              {doctorRow.display_name} — {dhp.subtitle}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && <KindError title={t.common.needHelp} description={errorMsg} />}

      {/* Action bar: ONE primary filled green button */}
      {!showJoinForm && (
        <div>
          <BigButton
            type="button"
            variant="default"
            onClick={() => {
              setShowJoinForm(true);
              setFormError(null);
            }}
          >
            <PlusCircle aria-hidden="true" />
            <span>{dhp.joinAnotherButton}</span>
          </BigButton>
        </div>
      )}

      {/* Join another hospital form using the hospital choice list */}
      {showJoinForm && (
        <InfoCard title={dhp.joinAnotherButton}>
          <form onSubmit={handleJoinSubmit} className="space-y-6" noValidate>
            <FormField
              id="doc-hosp-search"
              label={t.directoryPicker.searchLabel}
            >
              <div className="relative flex items-center gap-2 min-w-0">
                <Search
                  className="pointer-events-none absolute left-4 size-5 text-[#17724B]"
                  aria-hidden="true"
                />
                <Input
                  id="doc-hosp-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.directoryPicker.searchPlaceholder}
                  className="pl-12"
                />
              </div>
            </FormField>

            <div className="space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                <p className="text-[1.05rem] font-medium text-[#0B2E22] break-words">
                  {dhp.chooseHospitalLabel}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAllCities((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 py-1 text-[0.95rem] font-medium text-[#17724B] underline underline-offset-4 hover:bg-[#E3F2EA] cursor-pointer"
                >
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {showAllCities
                      ? t.directoryPicker.showCoimbatoreOnly
                      : t.directoryPicker.showOtherCities}
                  </span>
                </button>
              </div>

              {formError && (
                <p role="alert" className="text-[0.95rem] font-medium text-[#B5301B]">
                  {formError}
                </p>
              )}

              {loadingHospitals ? (
                <div className="rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] px-4 py-5 text-[1rem] text-[#1B4838]">
                  {t.directoryPicker.loadingDirectory}
                </div>
              ) : availableHospitals.length === 0 ? (
                <div className="rounded-xl border-2 border-[#76B292] bg-[#F1F8F4] px-4 py-5 text-[1rem] text-[#1B4838]">
                  {t.directoryPicker.noHospitalsFound}
                </div>
              ) : (
                <div
                  role="list"
                  aria-label={dhp.chooseHospitalLabel}
                  className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0"
                >
                  {availableHospitals.map((hospital) => {
                    const selected = hospital.id === selectedHospitalId;
                    const subline = [hospital.area, hospital.city]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <button
                        key={hospital.id}
                        type="button"
                        role="listitem"
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedHospitalId(selected ? "" : hospital.id);
                          setFormError(null);
                        }}
                        className={cn(
                          "flex min-h-[68px] w-full min-w-0 items-center justify-between gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition-colors cursor-pointer",
                          selected
                            ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                            : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                        )}
                      >
                        <span className="flex items-start gap-3 min-w-0 flex-1">
                          <Building2
                            className="mt-1 size-5 shrink-0 text-[#17724B]"
                            aria-hidden="true"
                          />
                          <span className="min-w-0 flex-1 space-y-0.5">
                            <span className="block text-[1rem] font-medium text-[#0B2E22] break-words">
                              {hospital.name}
                            </span>
                            <span className="block text-[0.9rem] text-[#1B4838] break-words">
                              {subline}
                            </span>
                          </span>
                        </span>
                        {selected && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#17724B] px-2.5 py-1 text-[0.8rem] font-medium text-white">
                            <Check className="size-4 shrink-0" aria-hidden="true" />
                            <span>{t.directoryPicker.selectedBadge}</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <FormField id="doc-hosp-message" label={dhp.messageLabel}>
              <Input
                id="doc-hosp-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={dhp.messagePlaceholder}
              />
            </FormField>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <BigButton type="submit" disabled={submitting}>
                <Send aria-hidden="true" />
                <span>
                  {submitting
                    ? dhp.submittingRequestButton
                    : dhp.submitRequestButton}
                </span>
              </BigButton>

              <BigButton
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => {
                  setShowJoinForm(false);
                  setSelectedHospitalId("");
                  setMessage("");
                  setFormError(null);
                }}
              >
                <X aria-hidden="true" />
                <span>{dhp.cancelFormButton}</span>
              </BigButton>
            </div>
          </form>
        </InfoCard>
      )}

      {/* Existing memberships list */}
      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-[1rem] text-[#1B4838]">
            {t.common.loading}
          </CardContent>
        </Card>
      ) : memberships.length === 0 ? (
        <EmptyState
          icon={<Building2 className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={dhp.emptyTitle}
          description={dhp.emptyBody}
        />
      ) : (
        <div className="space-y-4 min-w-0">
          {memberships.map((m) => {
            const location = [m.hospital_area, m.hospital_city, m.hospital_state]
              .filter(Boolean)
              .join(", ");
            const canLeave = m.status === "active" || m.status === "pending";

            return (
              <Card key={m.id} className="border-2 border-[#75B293] bg-white">
                <CardContent className="p-6 space-y-4 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 min-w-0">
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="text-[1.2rem] font-semibold text-[#0B2E22] break-words">
                        {m.hospital_name}
                      </h2>
                      {location && (
                        <p className="text-[0.95rem] text-[#1B4838] break-words">
                          {location}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0">{renderStatusBadge(m.status)}</div>
                  </div>

                  {m.message && (
                    <p className="text-[0.95rem] text-[#1B4838] break-words">
                      <span className="font-medium text-[#0B2E22]">
                        {dhp.messageLabel}:
                      </span>{" "}
                      {m.message}
                    </p>
                  )}

                  {(m.status === "rejected" || m.status === "removed") &&
                    m.rejection_reason && (
                      <div className="rounded-xl border border-[#B5301B] bg-[#FDF1EE] p-3 text-[0.95rem] text-[#8F2816] break-words">
                        <span className="font-medium">{dhp.reasonLabel}:</span>{" "}
                        {m.rejection_reason}
                      </div>
                    )}

                  {canLeave && (
                    <div>
                      <BigButton
                        type="button"
                        variant="outline"
                        disabled={leavingId === m.id}
                        onClick={() => setConfirmLeave(m)}
                      >
                        <LogOut aria-hidden="true" />
                        <span>{dhp.leaveButton}</span>
                      </BigButton>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmLeave)}
        title={dhp.confirmLeaveTitle}
        description={dhp.confirmLeaveBody.replace(
          "{name}",
          confirmLeave?.hospital_name ?? ""
        )}
        confirmLabel={dhp.leaveButton}
        cancelLabel={t.common.cancel}
        busy={Boolean(leavingId)}
        onCancel={() => setConfirmLeave(null)}
        onConfirm={() => void handleConfirmLeave()}
      />
    </PageContainer>
  );
}

export function DoctorHospitalsPage() {
  const { t } = useTranslation();
  const { isConfigured, user, loading: authLoading } = useAuth();
  const dhp = t.pages.doctorHospitalsPage;

  const [doctorRow, setDoctorRow] = useState<DoctorRow | null>(null);
  const [loadingDoc, setLoadingDoc] = useState(false);

  useEffect(() => {
    if (!isConfigured || !user) return;
    let cancelled = false;
    setLoadingDoc(true);
    void fetchOwnDoctorRow(user.id)
      .then((row) => {
        if (!cancelled) setDoctorRow(row);
      })
      .finally(() => {
        if (!cancelled) setLoadingDoc(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isConfigured, user]);

  if (!isConfigured) {
    return (
      <PageContainer>
        <h1 className="font-semibold text-[#0B2E22] break-words">{dhp.title}</h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (authLoading || loadingDoc) {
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
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={dhp.notDoctorTitle}
          description={dhp.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/login?role=doctor">
                <LogIn aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/doctor/apply">
                <UserPlus aria-hidden="true" />
                <span>{t.entryPages.doctors.secondaryCta}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (!doctorRow) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={dhp.notDoctorTitle}
          description={dhp.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/doctor/apply">
                <UserPlus aria-hidden="true" />
                <span>{t.entryPages.doctors.secondaryCta}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  if (doctorRow.status === "pending") {
    return (
      <PageContainer maxWidth="narrow" className="space-y-4">
        <h1 className="font-semibold text-[#0B2E22] break-words">{dhp.title}</h1>
        <WaitingStatus message={`${dhp.pendingVerificationTitle} — ${dhp.pendingVerificationBody}`} />
      </PageContainer>
    );
  }

  if (doctorRow.status !== "verified") {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<Stethoscope className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={dhp.notDoctorTitle}
          description={dhp.notDoctorBody}
          action={
            <BigButton asChild>
              <Link to="/doctor/apply">
                <UserPlus aria-hidden="true" />
                <span>{t.entryPages.doctors.secondaryCta}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <MfaGate>
      <VerifiedDoctorHospitalsContent doctorRow={doctorRow} />
    </MfaGate>
  );
}
