import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy, Pencil, Printer } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { useTranslation } from "@/src/i18n/LanguageContext";
import type { PatientRow } from "@/src/types/database";

interface HealthCardProps {
  patient: PatientRow;
  onEditDetails?: () => void;
}

export function HealthCard({ patient, onEditDetails }: HealthCardProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(patient.universal_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored cleanly if clipboard permission is unavailable
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const qrPayload = `unicase:card:${patient.universal_id}`;

  return (
    <div className="space-y-6">
      <Card className="print-card overflow-hidden">
        {/* Solid green card banner */}
        <div className="bg-[#1F8A5B] px-6 sm:px-8 py-5 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1F8A5B]"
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
                  fill="#1F8A5B"
                />
                <path
                  d="M12 8.75V14.25M9.25 11.5H14.75"
                  stroke="white"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <p className="font-[var(--font-display)] text-xl font-bold tracking-tight">
              {t.healthCard.cardHeading}
            </p>
          </div>
          {patient.is_minor && (
            <span className="text-sm font-semibold text-white">
              {t.healthCard.minorLabel}
            </span>
          )}
        </div>

        <CardContent className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left: Patient identity + server-generated Health Card ID */}
            <div className="md:col-span-7 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0F3D2E]">
                  {patient.full_name}
                </h2>
              </div>

              <div className="rounded-xl border border-[#B8DEC9] bg-[#CFEBDD] px-5 py-4">
                <p className="text-sm font-semibold text-[#0F3D2E] mb-1">
                  {t.healthCard.cardNumberLabel}
                </p>
                <p className="text-2xl sm:text-3xl font-bold tracking-wider text-[#0F3D2E] tabular-nums font-mono">
                  {patient.universal_id}
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <dt className="text-sm font-semibold text-[#2A5C4A]">
                    {t.healthCard.dobLabel}
                  </dt>
                  <dd className="text-base font-bold text-[#0F3D2E] tabular-nums">
                    {patient.dob}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-semibold text-[#2A5C4A]">
                    {t.healthCard.bloodGroupLabel}
                  </dt>
                  <dd className="text-base font-bold text-[#0F3D2E]">
                    {patient.blood_group || t.healthCard.notSet}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-semibold text-[#2A5C4A]">
                    {t.healthCard.genderLabel}
                  </dt>
                  <dd className="text-base font-bold text-[#0F3D2E]">
                    {patient.gender || t.healthCard.notSet}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-semibold text-[#2A5C4A]">
                    {t.healthCard.clinicLabel}
                  </dt>
                  <dd className="text-base font-bold text-[#0F3D2E]">
                    {patient.hospitals?.name || t.healthCard.notSet}
                  </dd>
                </div>

                {patient.doctors?.display_name && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm font-semibold text-[#2A5C4A]">
                      {t.healthCard.doctorLabel}
                    </dt>
                    <dd className="text-base font-bold text-[#0F3D2E]">
                      {patient.doctors.display_name} ·{" "}
                      {patient.doctors.specialty}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Right: Scannable QR Code */}
            <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-[#B8DEC9] bg-[#EAF6EF] p-6 text-center space-y-4">
              <div className="rounded-xl bg-white p-4 border border-[#B8DEC9]">
                <QRCodeSVG
                  value={qrPayload}
                  size={180}
                  bgColor="#FFFFFF"
                  fgColor="#0F3D2E"
                  level="M"
                  title={`${t.healthCard.cardHeading}: ${patient.universal_id}`}
                />
              </div>
              <p className="text-sm font-medium text-[#0F3D2E] max-w-[220px]">
                {t.healthCard.qrCaption}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Up to 3 clean primary actions */}
      <div className="no-print flex flex-wrap items-center gap-3.5">
        <Button type="button" size="lg" onClick={handlePrint}>
          <Printer aria-hidden="true" />
          <span>{t.healthCard.printCard}</span>
        </Button>

        <Button
          type="button"
          size="lg"
          variant="secondary"
          onClick={handleCopy}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span>
            {copied ? t.healthCard.copiedNumber : t.healthCard.copyNumber}
          </span>
        </Button>

        {onEditDetails && (
          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={onEditDetails}
          >
            <Pencil aria-hidden="true" />
            <span>{t.healthCard.updateDetails}</span>
          </Button>
        )}
      </div>
    </div>
  );
}
