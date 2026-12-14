import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FileQuestion,
  Home,
  Printer,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Card, CardContent } from "@/src/components/ui/card";
import { EmptyState } from "@/src/components/ui/empty-state";
import { DatabaseNotConnected } from "@/src/components/ui/database-not-connected";
import { Code128Barcode } from "@/src/components/prescriptions/Code128Barcode";
import { buildPrescriptionPath } from "@/src/lib/prescription-token";
import { isSupabaseConfigured, supabase } from "@/src/lib/supabase";
import { useTranslation } from "@/src/i18n/LanguageContext";
import type { PublicPrescriptionResult } from "@/src/types/database";

export function PublicPrescriptionPage() {
  const { token } = useParams<{ token: string }>();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<PublicPrescriptionResult | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client || !token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const loadPublicRx = async () => {
      setLoading(true);
      try {
        const { data, error } = await client.rpc("get_public_prescription", {
          input_token: token,
        });
        if (cancelled) return;
        if (error || !data) {
          setResult({ found: false, rate_limited: false, reason: "not_found" });
          return;
        }
        setResult(data as PublicPrescriptionResult);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPublicRx();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const formatDate = (value: string | null | undefined) => {
    if (!value) return "";
    return value.slice(0, 10);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-[#0F3D2E]">
          {t.publicRx.badge}
        </h1>
        <DatabaseNotConnected />
      </div>
    );
  }

  if (loading) {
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

  if (result?.rate_limited) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<ShieldCheck className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.publicRx.rateLimitedTitle}
          description={t.publicRx.rateLimitedBody}
          action={
            <Button asChild size="lg">
              <Link to="/scan">
                <QrCode aria-hidden="true" />
                <span>{t.publicRx.scanAnotherButton}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="outline">
              <Link to="/">
                <Home aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (!result?.found || !token) {
    const bodyText =
      result?.reason === "disabled"
        ? t.publicRx.disabledBody
        : result?.reason === "expired"
          ? t.publicRx.expiredBody
          : t.publicRx.notFoundBody;

    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <EmptyState
          icon={<FileQuestion className="size-8 text-[#1F8A5B]" aria-hidden="true" />}
          title={t.publicRx.notFoundTitle}
          description={bodyText}
          action={
            <Button asChild size="lg">
              <Link to="/scan">
                <QrCode aria-hidden="true" />
                <span>{t.publicRx.scanAnotherButton}</span>
              </Link>
            </Button>
          }
          secondaryAction={
            <Button asChild size="lg" variant="outline">
              <Link to="/">
                <Home aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const rxPath = buildPrescriptionPath(token);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Privacy confirmation banner */}
      <div className="no-print flex items-start gap-3 rounded-xl border border-[#1F8A5B] bg-[#CFEBDD] px-5 py-4 text-base font-semibold text-[#0F3D2E]">
        <ShieldCheck
          className="mt-0.5 size-5 shrink-0 text-[#1F8A5B]"
          aria-hidden="true"
        />
        <span>{t.publicRx.privacyBanner}</span>
      </div>

      {/* Printable prescription sheet — ONLY safe public fields */}
      <Card className="print-card border-2 border-[#1F8A5B]">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#CFEBDD] pb-5">
            <div className="space-y-1.5">
              <p className="text-sm font-bold uppercase tracking-wide text-[#1F8A5B]">
                {t.publicRx.badge}
              </p>
              {result.hospital_name && (
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0F3D2E]">
                  {result.hospital_name}
                  {result.hospital_city ? ` · ${result.hospital_city}` : ""}
                </h1>
              )}
              <p className="text-base font-semibold text-[#0F3D2E]">
                {t.publicRx.doctorLabel}: {result.doctor_name}
                {result.doctor_registration_no
                  ? ` · ${t.publicRx.regNoLabel}: ${result.doctor_registration_no}`
                  : ""}
              </p>
            </div>

            <div className="space-y-1 sm:text-right text-sm text-[#2A5C4A] tabular-nums">
              <p>
                <span className="font-semibold text-[#0F3D2E]">
                  {t.publicRx.issuedLabel}:{" "}
                </span>
                {formatDate(result.issued_at)}
              </p>
              {result.expires_at && (
                <p>
                  <span className="font-semibold text-[#0F3D2E]">
                    {t.publicRx.expiresLabel}:{" "}
                  </span>
                  {formatDate(result.expires_at)}
                </p>
              )}
            </div>
          </div>

          {/* Patient FIRST NAME and AGE ONLY (never universal_id, address, phone, or history) */}
          <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#2A5C4A]">
                {t.publicRx.patientHeading}
              </p>
              <p className="text-xl font-bold text-[#0F3D2E]">
                {result.patient_first_name}
                {typeof result.patient_age_years === "number"
                  ? ` · ${t.publicRx.yearsOld.replace(
                      "{age}",
                      String(result.patient_age_years)
                    )}`
                  : ""}
              </p>
            </div>
            {result.diagnosis && (
              <div className="sm:text-right">
                <p className="text-sm font-semibold text-[#2A5C4A]">
                  {t.publicRx.diagnosisLabel}
                </p>
                <p className="text-base font-bold text-[#0F3D2E]">
                  {result.diagnosis}
                </p>
              </div>
            )}
          </div>

          {/* Medicines table */}
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-[#0F3D2E]">
              {t.publicRx.medicinesTitle}
            </h2>
            <div className="overflow-x-auto rounded-xl border border-[#B8DEC9]">
              <table className="w-full text-left text-base border-collapse">
                <thead>
                  <tr className="bg-[#EAF6EF] text-[#0F3D2E] text-sm font-bold">
                    <th className="px-4 py-3">{t.publicRx.colMedicine}</th>
                    <th className="px-4 py-3">{t.publicRx.colStrength}</th>
                    <th className="px-4 py-3">{t.publicRx.colDose}</th>
                    <th className="px-4 py-3">{t.publicRx.colFrequency}</th>
                    <th className="px-4 py-3">{t.publicRx.colDuration}</th>
                    <th className="px-4 py-3">{t.publicRx.colInstructions}</th>
                  </tr>
                </thead>
                <tbody>
                  {(result.items ?? []).map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-[#CFEBDD] text-[#0F3D2E]"
                    >
                      <td className="px-4 py-3 font-bold">{item.medicine}</td>
                      <td className="px-4 py-3">{item.strength || "—"}</td>
                      <td className="px-4 py-3">{item.dose || "—"}</td>
                      <td className="px-4 py-3">{item.frequency || "—"}</td>
                      <td className="px-4 py-3">{item.duration || "—"}</td>
                      <td className="px-4 py-3">{item.instructions || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {result.notes && (
            <div className="rounded-xl border border-[#B8DEC9] bg-[#EAF6EF] p-4 space-y-1">
              <p className="text-sm font-bold text-[#0F3D2E]">
                {t.publicRx.notesLabel}
              </p>
              <p className="text-base text-[#0F3D2E]">{result.notes}</p>
            </div>
          )}

          {/* Code128 barcode & Print */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#CFEBDD] pt-5">
            <Code128Barcode value={rxPath} />

            <div className="no-print flex flex-wrap gap-3">
              <Button
                type="button"
                size="lg"
                variant="secondary"
                onClick={() => window.print()}
              >
                <Printer aria-hidden="true" />
                <span>{t.publicRx.printButton}</span>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/scan">
                  <QrCode aria-hidden="true" />
                  <span>{t.publicRx.scanAnotherButton}</span>
                </Link>
              </Button>
            </div>
          </div>

          <p className="text-sm text-[#2A5C4A]">{t.publicRx.disclaimer}</p>
        </CardContent>
      </Card>
    </div>
  );
}
