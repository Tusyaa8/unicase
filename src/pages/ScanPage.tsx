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
import { Button } from "@/src/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { KindError } from "@/src/components/ui/kind-error";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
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

  // Keep USB barcode scanner input focused cleanly on mount
  useEffect(() => {
    usbInputRef.current?.focus();
  }, []);

  // Load verified doctor/nurse role only when signed in (public /rx scanning needs NO login)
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

      // 1. Public prescription barcode / URL (/rx/<token> or rx_<hex>) — NO login needed
      const rxToken = extractPrescriptionToken(rawInput);
      if (rxToken) {
        await openPrescription(rxToken);
        return;
      }

      // 2. Health Card lookup (UCN-XXXX-XXXX-C) — requires verified doctor or nurse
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

  // Auto-submit for USB barcode scanners that either send Enter OR paste/emit a complete /rx/<token> string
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
          { fps: 12, qrbox: { width: 280, height: 150 } },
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

      setSentSuccess("consent");
      setLookupResult(null);
      setReason("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#CFEBDD] px-3.5 py-1.5 text-sm font-bold text-[#0F3D2E]">
            <ShieldCheck className="size-4 text-[#1F8A5B]" aria-hidden="true" />
            <span>{t.scan.publicBadge}</span>
          </div>
          <h1 className="text-3xl font-bold text-[#0F3D2E]">{t.scan.title}</h1>
          <p className="text-lg text-[#2A5C4A]">{t.scan.subtitle}</p>
        </div>

        {(doctorRow || nurseRow) && (
          <Button asChild variant="outline">
            <Link to={nurseRow ? "/nurse" : "/doctor"}>
              <ArrowLeft aria-hidden="true" />
              <span>{nurseRow ? t.nurse.title : t.scan.backToDoctor}</span>
            </Link>
          </Button>
        )}
      </div>

      {!isConfigured && <DatabaseNotConnected />}

      {/* Public Camera + USB Barcode Scanner Card */}
      <Card className="border-2 border-[#1F8A5B]">
        <CardContent className="p-6 space-y-6">
          {/* USB Barcode Scanner auto-submit field */}
          <form onSubmit={handleManualSubmit} className="space-y-3">
            <div className="flex items-center gap-2">
              <Barcode className="size-5 text-[#1F8A5B]" aria-hidden="true" />
              <Label htmlFor="scan-usb-input" className="mb-0 text-lg font-bold">
                {t.scan.usbScannerLabel}
              </Label>
            </div>
            <p className="text-base text-[#2A5C4A]">{t.scan.usbScannerHint}</p>

            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                ref={usbInputRef}
                id="scan-usb-input"
                autoFocus
                autoComplete="off"
                value={scanInput}
                onChange={(e) => handleUsbInputChange(e.target.value)}
                placeholder={t.scan.usbScannerPlaceholder}
                className="flex-1 min-h-[56px] font-mono"
              />
              <Button type="submit" size="lg" disabled={searching}>
                <Search aria-hidden="true" />
                <span>{t.scan.findCardButton}</span>
              </Button>
            </div>
          </form>

          {/* Camera QR & Code128 Barcode Scanner */}
          <div className="space-y-4 pt-4 border-t border-[#CFEBDD]">
            <div className="flex flex-wrap items-center gap-3">
              {!scanningCamera ? (
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() => void startCameraScan()}
                >
                  <Camera aria-hidden="true" />
                  <span>{t.scan.cameraButton}</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => void stopCamera()}
                >
                  <CameraOff aria-hidden="true" />
                  <span>{t.scan.stopCameraButton}</span>
                </Button>
              )}
            </div>

            {cameraMessage && (
              <p className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] px-4 py-3 text-base text-[#0F3D2E]">
                {cameraMessage}
              </p>
            )}

            {scanningCamera && (
              <div
                id={scannerElementId}
                className="overflow-hidden rounded-xl border border-[#B8DEC9] bg-black"
              />
            )}
          </div>
        </CardContent>
      </Card>

      {staffLoginNotice && (
        <Card className="border-[#F0B45B] bg-[#FFF4DF]">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <QrCode className="size-6 shrink-0 text-[#B45309] mt-0.5" aria-hidden="true" />
              <p className="text-base font-semibold text-[#0F3D2E]">
                {t.scan.staffCardLoginRequired}
              </p>
            </div>
            {!user && (
              <Button asChild size="lg" variant="secondary" className="shrink-0">
                <Link to="/login">
                  <LogIn aria-hidden="true" />
                  <span>{t.nav.signIn}</span>
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {lookupError && (
        <KindError title={t.common.needHelp} description={lookupError} />
      )}

      {sentSuccess && (
        <Card className="border-2 border-[#1F8A5B]">
          <CardContent className="p-6 flex items-start gap-3">
            <CheckCircle2
              className="size-6 shrink-0 text-[#1F8A5B] mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-[#0F3D2E]">
                {sentSuccess === "transfer"
                  ? t.transfers.pageTitle
                  : t.scan.requestSentTitle}
              </h2>
              <p className="text-base text-[#2A5C4A]">
                {sentSuccess === "transfer"
                  ? t.transfers.transferSentMessage
                  : t.scan.requestSentBody}
              </p>
              {sentSuccess === "transfer" && doctorRow && (
                <Button asChild variant="secondary">
                  <Link to="/doctor/transfers">
                    <ArrowRightLeft aria-hidden="true" />
                    <span>{t.transfers.viewTransfersLink}</span>
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Care-team Health Card consent/transfer flow stays MFA-gated */}
      {lookupResult && (doctorRow || nurseRow) && (
        <MfaGate>
          <Card className="border-2 border-[#1F8A5B]">
            <CardHeader>
              <CardTitle>{t.scan.foundPatientTitle}</CardTitle>
              <p className="font-mono text-xl font-bold text-[#0F3D2E]">
                {lookupResult.universal_id}
              </p>
              <p className="text-base text-[#2A5C4A]">
                {t.doctor.cardExistsNoPiiNote}
              </p>
              {nurseRow && (
                <p className="text-sm font-semibold text-[#1F8A5B]">
                  {t.nurse.limitedScopeNote}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {doctorRow && (
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    size="lg"
                    variant={requestMode === "consent" ? "default" : "outline"}
                    onClick={() => setRequestMode("consent")}
                  >
                    <Send aria-hidden="true" />
                    <span>{t.scan.sendRequestButton}</span>
                  </Button>
                  <Button
                    type="button"
                    size="lg"
                    variant={requestMode === "transfer" ? "default" : "secondary"}
                    onClick={() => setRequestMode("transfer")}
                  >
                    <ArrowRightLeft aria-hidden="true" />
                    <span>{t.transfers.requestTransferButton}</span>
                  </Button>
                </div>
              )}

              {requestMode === "consent" ? (
                <form onSubmit={handleSendRequest} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="scan-request-reason">
                      {t.scan.requestReasonLabel}
                    </Label>
                    <Input
                      id="scan-request-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder={t.scan.requestReasonPlaceholder}
                    />
                  </div>
                  <Button type="submit" size="lg" disabled={sending}>
                    <Send aria-hidden="true" />
                    <span>{t.scan.sendRequestButton}</span>
                  </Button>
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
                      setSentSuccess("transfer");
                      setLookupResult(null);
                      setRequestMode("consent");
                    }}
                  />
                )
              )}
            </CardContent>
          </Card>
        </MfaGate>
      )}
    </div>
  );
}
