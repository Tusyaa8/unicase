import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import {
  ArrowLeft,
  ArrowRightLeft,
  Barcode,
  Camera,
  CameraOff,
  CheckCircle2,
  LogIn,
  QrCode,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
import { FormField } from "@/src/components/ui/form-field";
import { Input } from "@/src/components/ui/input";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { useToast } from "@/src/components/ui/toast";
import { MfaGate } from "@/src/components/security/MfaGate";
import { TransferRequestPanel } from "@/src/components/care/TransferRequestPanel";
import { useAuth } from "@/src/context/AuthContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import {
  emitNotificationsUpdated,
  triggerNotificationEmail,
} from "@/src/lib/notifications";
import {
  buildPrescriptionPath,
  extractPrescriptionToken,
} from "@/src/lib/prescription-token";
import { supabase } from "@/src/lib/supabase";
import {
  extractHealthCardCode,
  isValidHealthCardCode,
} from "@/src/lib/universal-id";
import type {
  DoctorRow,
  FindForRequestResult,
  NurseRow,
} from "@/src/types/database";

export function ScanPage() {
  const { t } = useTranslation();
  const { isConfigured, user, profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const scannerElementId = useId().replace(/:/g, "");

  const [doctorRow, setDoctorRow] = useState<DoctorRow | null>(null);
  const [nurseRow, setNurseRow] = useState<NurseRow | null>(null);

  const [scanInput, setScanInput] = useState("");
  const [lookupResult, setLookupResult] = useState<FindForRequestResult | null>(
    null
  );
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [staffLoginNotice, setStaffLoginNotice] = useState(false);
  const [searching, setSearching] = useState(false);

  const [reason, setReason] = useState("");
  const [requestMode, setRequestMode] = useState<"consent" | "transfer">(
    "consent"
  );
  const [sending, setSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState<"consent" | "transfer" | null>(
    null
  );

  const [scanningCamera, setScanningCamera] = useState(false);
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const qrInstanceRef = useRef<Html5Qrcode | null>(null);
  const usbInputRef = useRef<HTMLInputElement | null>(null);
  const navigatedRef = useRef(false);

  const stopCamera = useCallback(async () => {
    const inst = qrInstanceRef.current;
    qrInstanceRef.current = null;
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
      try {
        inst.clear();
      } catch {
        // Ignore clear errors
      }
    }
    setScanningCamera(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  useEffect(() => {
    usbInputRef.current?.focus();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!isConfigured || !user || !client) {
      setDoctorRow(null);
      setNurseRow(null);
      return;
    }

    let cancelled = false;
    const loadCareTeamIdentity = async () => {
      if (profile?.role === "doctor") {
        const { data } = await client
          .from("doctors")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("user_id", user.id)
          .eq("status", "verified")
          .maybeSingle();
        if (!cancelled) {
          setDoctorRow((data as DoctorRow | null) ?? null);
          setNurseRow(null);
        }
      } else if (profile?.role === "nurse") {
        const { data } = await client
          .from("nurses")
          .select("*, hospitals:hospital_id(name, city)")
          .eq("user_id", user.id)
          .eq("status", "verified")
          .maybeSingle();
        if (!cancelled) {
          setNurseRow((data as NurseRow | null) ?? null);
          setDoctorRow(null);
        }
      } else if (!cancelled) {
        setDoctorRow(null);
        setNurseRow(null);
      }
    };

    void loadCareTeamIdentity();
    return () => {
      cancelled = true;
    };
  }, [isConfigured, user, profile?.role]);

  const openPrescription = useCallback(
    async (token: string) => {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      await stopCamera();
      navigate(buildPrescriptionPath(token));
    },
    [navigate, stopCamera]
  );

  const handleDecodedOrTyped = useCallback(
    async (rawInput: string) => {
      setLookupError(null);
      setStaffLoginNotice(false);
      setLookupResult(null);
      setRequestMode("consent");
      setSentSuccess(null);

      const rxToken = extractPrescriptionToken(rawInput);
      if (rxToken) {
        await openPrescription(rxToken);
        return;
      }

      const cardCode = extractHealthCardCode(rawInput);
      if (!isValidHealthCardCode(cardCode)) {
        setLookupError(t.scan.invalidCodeError);
        return;
      }

      if (!user || (!doctorRow && !nurseRow)) {
        setStaffLoginNotice(true);
        return;
      }

      const client = supabase;
      if (!client) {
        setLookupError(t.common.dbNotConnectedTitle);
        return;
      }

      setScanInput(cardCode);
      setSearching(true);
      try {
        const { data, error } = await client.rpc("find_for_request", {
          input_universal_id: cardCode,
        });

        if (error || !Array.isArray(data) || data.length === 0) {
          setLookupError(t.scan.notFoundError);
          return;
        }

        const row = data[0] as FindForRequestResult;
        if (row.rate_limited) {
          setLookupError(t.doctor.rateLimitedMessage);
          return;
        }
        if (!row.card_exists || !row.patient_id) {
          setLookupError(t.scan.notFoundError);
          return;
        }
        setLookupResult(row);
      } finally {
        setSearching(false);
      }
    },
    [
      doctorRow,
      nurseRow,
      openPrescription,
      t.common.dbNotConnectedTitle,
      t.doctor.rateLimitedMessage,
      t.scan.invalidCodeError,
      t.scan.notFoundError,
      user,
    ]
  );

  const handleUsbInputChange = (value: string) => {
    setScanInput(value);
    const trimmed = value.trim();
    if (
      /\/rx\/rx_[0-9a-f]{32,64}$/i.test(trimmed) ||
      /^rx_[0-9a-f]{40}$/i.test(trimmed)
    ) {
      const rxToken = extractPrescriptionToken(trimmed);
      if (rxToken) {
        void openPrescription(rxToken);
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleDecodedOrTyped(scanInput);
  };

  const startCameraScan = async () => {
    setCameraMessage(null);
    setLookupError(null);
    setStaffLoginNotice(false);
    navigatedRef.current = false;
    setScanningCamera(true);

    window.setTimeout(async () => {
      try {
        const containerWidth =
          document.getElementById(scannerElementId)?.clientWidth || 280;
        const boxWidth = Math.min(240, Math.max(160, Math.floor(containerWidth - 36)));
        const scanner = new Html5Qrcode(scannerElementId, {
          verbose: false,
          formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.CODE_128,
          ],
        });
        qrInstanceRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 12, qrbox: { width: boxWidth, height: 140 } },
          (decodedText) => {
            const rxToken = extractPrescriptionToken(decodedText);
            if (rxToken) {
              void openPrescription(rxToken);
              return;
            }
            const cardCode = extractHealthCardCode(decodedText);
            if (isValidHealthCardCode(cardCode)) {
              void stopCamera();
              void handleDecodedOrTyped(cardCode);
            }
          },
          () => {
            // Ignore per-frame decode misses
          }
        );
      } catch {
        await stopCamera();
        setCameraMessage(t.scan.cameraPermissionHint);
      }
    }, 60);
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = supabase;
    if (!client || !user || !lookupResult?.patient_id) return;
    if (!doctorRow && !nurseRow) return;

    const isNurse = Boolean(nurseRow);
    setSending(true);
    setLookupError(null);
    try {
      const { error } = await client.from("access_requests").insert({
        patient_id: lookupResult.patient_id,
        requester_user_id: user.id,
        requester_role: isNurse ? "nurse" : "doctor",
        hospital_id: isNurse
          ? nurseRow?.hospital_id ?? null
          : doctorRow?.hospital_id ?? null,
        reason: reason.trim() || null,
        scope_requested: isNurse
          ? {
              mode: "categories",
              categories: ["patient_card", "vitals", "allergy_record"],
              nurse_limited: true,
            }
          : {
              mode: "all",
              categories: [],
              nurse_limited: false,
            },
        status: "pending",
      });

      if (error) {
        setLookupError(t.share.errorAction);
        return;
      }

      await client.from("audit_logs").insert({
        user_id: user.id,
        patient_id: lookupResult.patient_id,
        action: isNurse
          ? "access_requested_by_nurse_scan"
          : "access_requested_by_doctor_scan",
        details: { universal_id: lookupResult.universal_id },
      });

      emitNotificationsUpdated();
      void triggerNotificationEmail({
        event: "access_requested",
        patientId: lookupResult.patient_id,
      });

      showToast(t.scan.requestSentTitle, "success");
      setSentSuccess("consent");
      setLookupResult(null);
      setReason("");
    } finally {
      setSending(false);
    }
  };

  return (
    <PageContainer maxWidth="narrow">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 min-w-0">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="inline-flex items-center gap-2 rounded-xl border border-[#17724B] bg-[#D5EDE0] px-3.5 py-1.5 text-[0.9rem] font-bold text-[#0B2E22]">
            <ShieldCheck className="size-4 shrink-0 text-[#17724B]" aria-hidden="true" />
            <span className="break-words">{t.scan.publicBadge}</span>
          </div>
          <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22] break-words">
            {t.scan.title}
          </h1>
          <p className="text-[1rem] text-[#1B4838] break-words">{t.scan.subtitle}</p>
        </div>

        {(doctorRow || nurseRow) && (
          <BigButton asChild variant="outline" className="shrink-0">
            <Link to={nurseRow ? "/nurse" : "/doctor"}>
              <ArrowLeft aria-hidden="true" />
              <span>{nurseRow ? t.nurse.title : t.scan.backToDoctor}</span>
            </Link>
          </BigButton>
        )}
      </div>

      {!isConfigured && <DatabaseNotConnected />}

      {/* Public Camera + USB Barcode Scanner Card */}
      <InfoCard highlighted contentClassName="space-y-6">
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <FormField
            id="scan-usb-input"
            label={t.scan.usbScannerLabel}
            hint={t.scan.usbScannerHint}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Barcode className="size-6 shrink-0 text-[#17724B]" aria-hidden="true" />
              <Input
                ref={usbInputRef}
                id="scan-usb-input"
                autoFocus
                autoComplete="off"
                value={scanInput}
                onChange={(e) => handleUsbInputChange(e.target.value)}
                placeholder={t.scan.usbScannerPlaceholder}
                className="font-mono min-w-0"
              />
            </div>
          </FormField>

          <BigButton
            type="submit"
            variant={lookupResult ? "outline" : "default"}
            disabled={searching}
          >
            <Search aria-hidden="true" />
            <span>{t.scan.findCardButton}</span>
          </BigButton>
        </form>

        {/* Camera QR & Code128 Barcode Scanner */}
        <div className="space-y-4 pt-4 border-t-2 border-[#D5EDE0] min-w-0">
          {!scanningCamera ? (
            <BigButton
              type="button"
              variant="outline"
              onClick={() => void startCameraScan()}
            >
              <Camera aria-hidden="true" />
              <span>{t.scan.cameraButton}</span>
            </BigButton>
          ) : (
            <BigButton
              type="button"
              variant="outline"
              onClick={() => void stopCamera()}
            >
              <CameraOff aria-hidden="true" />
              <span>{t.scan.stopCameraButton}</span>
            </BigButton>
          )}

          {cameraMessage && (
            <p className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] px-4 py-3 text-[1rem] text-[#0B2E22] break-words">
              {cameraMessage}
            </p>
          )}

          {scanningCamera && (
            <div
              id={scannerElementId}
              className="w-full max-w-full overflow-hidden rounded-xl border-2 border-[#75B090] bg-black"
            />
          )}
        </div>
      </InfoCard>

      {staffLoginNotice && (
        <InfoCard className="border-2 border-[#D98218] bg-[#FFF4DF]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <QrCode
                className="size-6 shrink-0 text-[#7A4406] mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[1rem] font-semibold text-[#0B2E22] break-words">
                {t.scan.staffCardLoginRequired}
              </p>
            </div>
            {!user && (
              <BigButton asChild variant="outline" className="shrink-0">
                <Link to="/login">
                  <LogIn aria-hidden="true" />
                  <span>{t.nav.signIn}</span>
                </Link>
              </BigButton>
            )}
          </div>
        </InfoCard>
      )}

      {lookupError && (
        <KindError title={t.common.needHelp} description={lookupError} />
      )}

      {sentSuccess && (
        <InfoCard highlighted>
          <div className="flex items-start gap-3 min-w-0">
            <CheckCircle2
              className="size-6 shrink-0 text-[#17724B] mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-3 min-w-0 flex-1">
              <h2 className="text-[1.25rem] font-bold text-[#0B2E22] break-words">
                {sentSuccess === "transfer"
                  ? t.transfers.pageTitle
                  : t.scan.requestSentTitle}
              </h2>
              <p className="text-[1rem] text-[#1B4838] break-words">
                {sentSuccess === "transfer"
                  ? t.transfers.transferSentMessage
                  : t.scan.requestSentBody}
              </p>
              {sentSuccess === "transfer" && doctorRow && (
                <BigButton asChild variant="outline">
                  <Link to="/doctor/transfers">
                    <ArrowRightLeft aria-hidden="true" />
                    <span>{t.transfers.viewTransfersLink}</span>
                  </Link>
                </BigButton>
              )}
            </div>
          </div>
        </InfoCard>
      )}

      {/* Care-team Health Card consent/transfer flow stays MFA-gated */}
      {lookupResult && (doctorRow || nurseRow) && (
        <MfaGate>
          <InfoCard
            highlighted
            title={t.scan.foundPatientTitle}
            description={t.doctor.cardExistsNoPiiNote}
            contentClassName="space-y-4"
          >
            <p className="font-mono text-[1.25rem] font-bold text-[#0B2E22] break-all">
              {lookupResult.universal_id}
            </p>
            {nurseRow && (
              <p className="text-[0.95rem] font-semibold text-[#17724B] break-words">
                {t.nurse.limitedScopeNote}
              </p>
            )}

            {doctorRow && (
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <BigButton
                  type="button"
                  variant={requestMode === "consent" ? "default" : "outline"}
                  onClick={() => setRequestMode("consent")}
                >
                  <Send aria-hidden="true" />
                  <span>{t.scan.sendRequestButton}</span>
                </BigButton>
                <BigButton
                  type="button"
                  variant={requestMode === "transfer" ? "default" : "outline"}
                  onClick={() => setRequestMode("transfer")}
                >
                  <ArrowRightLeft aria-hidden="true" />
                  <span>{t.transfers.requestTransferButton}</span>
                </BigButton>
              </div>
            )}

            {requestMode === "consent" ? (
              <form onSubmit={handleSendRequest} className="space-y-4">
                <FormField
                  id="scan-request-reason"
                  label={t.scan.requestReasonLabel}
                  optionalText={t.common.optional}
                >
                  <Input
                    id="scan-request-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t.scan.requestReasonPlaceholder}
                  />
                </FormField>

                <BigButton type="submit" disabled={sending}>
                  <Send aria-hidden="true" />
                  <span>{t.scan.sendRequestButton}</span>
                </BigButton>
              </form>
            ) : (
              doctorRow &&
              lookupResult.patient_id &&
              lookupResult.universal_id && (
                <TransferRequestPanel
                  patientId={lookupResult.patient_id}
                  universalId={lookupResult.universal_id}
                  onCancel={() => setRequestMode("consent")}
                  onSuccess={() => {
                    showToast(t.transfers.transferSentMessage, "success");
                    setSentSuccess("transfer");
                    setLookupResult(null);
                    setRequestMode("consent");
                  }}
                />
              )
            )}
          </InfoCard>
        </MfaGate>
      )}
    </PageContainer>
  );
}
