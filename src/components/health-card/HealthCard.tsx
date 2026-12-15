import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Pencil, Printer } from "lucide-react";
import { BigButton } from "@/src/components/ui/big-button";
import { Card, CardContent } from "@/src/components/ui/card";
import { useToast } from "@/src/components/ui/toast";
import { useTranslation } from "@/src/i18n/LanguageContext";
import type { PatientRow } from "@/src/types/database";

interface HealthCardProps {
  patient: PatientRow;
  onEditDetails?: () => void;
}

export function HealthCard({ patient, onEditDetails }: HealthCardProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(patient.universal_id);
      setCopied(true);
      showToast(t.healthCard.copiedNumber, "success");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback ignored cleanly if clipboard permission is unavailable
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const qrPayload = `unicase:card:${patient.universal_id}`;

  return (
    <div className="space-y-6 min-w-0">
      <Card className="print-card overflow-hidden">
        {/* Solid green card banner */}
        <div className="bg-[#17724B] px-5 sm:px-7 py-4 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#17724B]"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="size-5"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 20.5C12 20.5 4 15.2 4 9.2C4 6.5 6.1 4.5 8.7 4.5C10.2 4.5 11.4 5.2 12 6.3C12.6 5.2 13.8 4.5 15.3 4.5C17.9 4.5 20 6.5 20 9.2C20 15.2 12 20.5 12 20.5Z"
                  fill="#17724B"
                />
                <path
                  d="M12 8.75V14.25M9.25 11.5H14.75"
                  stroke="white"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <p className="font-[var(--font-display)] text-[1.1rem] font-bold tracking-tight break-words">
              {t.healthCard.cardHeading}
            </p>
          </div>
          {patient.is_minor && (
            <span className="text-[0.9rem] font-bold text-white">
              {t.healthCard.minorLabel}
            </span>
          )}
        </div>

        <CardContent className="p-5 sm:p-7">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center min-w-0">
            {/* Left: Patient identity + server-generated Health Card ID */}
            <div className="md:col-span-7 space-y-5 min-w-0">
              <h2 className="font-bold text-[#0B2E22] break-words">
                {patient.full_name}
              </h2>

              <div className="rounded-xl border-2 border-[#76B292] bg-[#D5EDE0] px-4 py-3.5 min-w-0">
                <p className="text-[0.9rem] font-bold text-[#0B2E22] mb-1">
                  {t.healthCard.cardNumberLabel}
                </p>
                <p className="text-[1.35rem] sm:text-[1.5rem] font-bold tracking-wider text-[#0B2E22] tabular-nums font-mono break-all">
                  {patient.universal_id}
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 min-w-0">
                <div className="min-w-0">
                  <dt className="text-[0.9rem] font-bold text-[#1B4838]">
                    {t.healthCard.dobLabel}
                  </dt>
                  <dd className="text-[1rem] font-bold text-[#0B2E22] tabular-nums break-words">
                    {patient.dob}
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-[0.9rem] font-bold text-[#1B4838]">
                    {t.healthCard.bloodGroupLabel}
                  </dt>
                  <dd className="text-[1rem] font-bold text-[#0B2E22] break-words">
                    {patient.blood_group || t.healthCard.notSet}
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-[0.9rem] font-bold text-[#1B4838]">
                    {t.healthCard.genderLabel}
                  </dt>
                  <dd className="text-[1rem] font-bold text-[#0B2E22] break-words">
                    {patient.gender || t.healthCard.notSet}
                  </dd>
                </div>

                <div className="min-w-0">
                  <dt className="text-[0.9rem] font-bold text-[#1B4838]">
                    {t.healthCard.clinicLabel}
                  </dt>
                  <dd className="text-[1rem] font-bold text-[#0B2E22] break-words">
                    {patient.hospitals?.name || t.healthCard.notSet}
                  </dd>
                </div>

                {patient.doctors?.display_name && (
                  <div className="sm:col-span-2 min-w-0">
                    <dt className="text-[0.9rem] font-bold text-[#1B4838]">
                      {t.healthCard.doctorLabel}
                    </dt>
                    <dd className="text-[1rem] font-bold text-[#0B2E22] break-words">
                      {patient.doctors.display_name} ·{" "}
                      {patient.doctors.specialty}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Right: Scannable QR Code */}
            <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border-2 border-[#76B292] bg-[#F1F8F4] p-5 text-center space-y-3 min-w-0">
              <div className="rounded-xl bg-white p-3 border-2 border-[#76B292] max-w-full">
                <QRCodeSVG
                  value={qrPayload}
                  size={164}
                  bgColor="#FFFFFF"
                  fgColor="#0B2E22"
                  level="M"
                  className="max-w-full h-auto"
                  title={`${t.healthCard.cardHeading}: ${patient.universal_id}`}
                />
              </div>
              <p className="text-[0.9rem] font-semibold text-[#0B2E22] max-w-[220px] break-words">
                {t.healthCard.qrCaption}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* One primary button + outlined secondary buttons */}
      <div className="no-print flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
        <BigButton type="button" variant="default" onClick={handlePrint}>
          <Printer aria-hidden="true" />
          <span>{t.healthCard.printCard}</span>
        </BigButton>

        <BigButton type="button" variant="outline" onClick={handleCopy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span>
            {copied ? t.healthCard.copiedNumber : t.healthCard.copyNumber}
          </span>
        </BigButton>

        {onEditDetails && (
          <BigButton type="button" variant="outline" onClick={onEditDetails}>
            <Pencil aria-hidden="true" />
            <span>{t.healthCard.updateDetails}</span>
          </BigButton>
        )}
      </div>
    </div>
  );
}
