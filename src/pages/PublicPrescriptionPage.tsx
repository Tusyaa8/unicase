import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FileQuestion,
  Home,
  Printer,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { PageContainer } from "@/src/components/ui/page-container";
import { BigButton } from "@/src/components/ui/big-button";
import { InfoCard } from "@/src/components/ui/info-card";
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
      <PageContainer maxWidth="narrow">
        <h1 className="text-[1.6rem] sm:text-[1.8rem] font-bold text-[#0B2E22]">
          {t.publicRx.badge}
        </h1>
        <DatabaseNotConnected />
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer maxWidth="narrow">
        <InfoCard>
          <p className="py-4 text-center text-[1rem] font-medium text-[#1B4838]">
            {t.common.loading}
          </p>
        </InfoCard>
      </PageContainer>
    );
  }

  if (result?.rate_limited) {
    return (
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<ShieldCheck className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.publicRx.rateLimitedTitle}
          description={t.publicRx.rateLimitedBody}
          action={
            <BigButton asChild>
              <Link to="/scan">
                <QrCode aria-hidden="true" />
                <span>{t.publicRx.scanAnotherButton}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/">
                <Home aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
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
      <PageContainer maxWidth="narrow">
        <EmptyState
          icon={<FileQuestion className="size-8 text-[#17724B]" aria-hidden="true" />}
          title={t.publicRx.notFoundTitle}
          description={bodyText}
          action={
            <BigButton asChild>
              <Link to="/scan">
                <QrCode aria-hidden="true" />
                <span>{t.publicRx.scanAnotherButton}</span>
              </Link>
            </BigButton>
          }
          secondaryAction={
            <BigButton asChild variant="outline">
              <Link to="/">
                <Home aria-hidden="true" />
                <span>{t.common.backToHome}</span>
              </Link>
            </BigButton>
          }
        />
      </PageContainer>
    );
  }

  const rxPath = buildPrescriptionPath(token);
  const items = result.items ?? [];

  return (
    <PageContainer>
      {/* Privacy confirmation banner */}
      <div className="no-print flex items-start gap-3 rounded-2xl border-2 border-[#17724B] bg-[#D5EDE0] px-5 py-4 text-[1rem] font-semibold text-[#0B2E22] min-w-0">
        <ShieldCheck
          className="mt-1 size-6 shrink-0 text-[#17724B]"
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">{t.publicRx.privacyBanner}</span>
      </div>

      {/* Printable prescription sheet — ONLY safe public fields */}
      <Card className="print-card border-2 border-[#17724B]">
        <CardContent className="p-5 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-[#B5DEC8] pb-5 min-w-0">
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-[0.9rem] font-bold uppercase tracking-wide text-[#17724B]">
                {t.publicRx.badge}
              </p>
              {result.hospital_name && (
                <h1 className="text-[1.4rem] sm:text-[1.75rem] font-bold text-[#0B2E22] break-words">
                  {result.hospital_name}
                  {result.hospital_city ? ` · ${result.hospital_city}` : ""}
                </h1>
              )}
              <p className="text-[1rem] font-semibold text-[#0B2E22] break-words">
                {t.publicRx.doctorLabel}: {result.doctor_name}
                {result.doctor_registration_no
                  ? ` · ${t.publicRx.regNoLabel}: ${result.doctor_registration_no}`
                  : ""}
              </p>
            </div>

            <div className="space-y-1 sm:text-right text-[0.95rem] text-[#1B4838] tabular-nums shrink-0">
              <p>
                <span className="font-bold text-[#0B2E22]">
                  {t.publicRx.issuedLabel}:{" "}
                </span>
                {formatDate(result.issued_at)}
              </p>
              {result.expires_at && (
                <p>
                  <span className="font-bold text-[#0B2E22]">
                    {t.publicRx.expiresLabel}:{" "}
                  </span>
                  {formatDate(result.expires_at)}
                </p>
              )}
            </div>
          </div>

          {/* Patient FIRST NAME and AGE ONLY */}
          <div className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 flex flex-wrap items-center justify-between gap-3 min-w-0">
            <div className="min-w-0">
              <p className="text-[0.9rem] font-semibold text-[#1B4838]">
                {t.publicRx.patientHeading}
              </p>
              <p className="text-[1.15rem] font-bold text-[#0B2E22] break-words">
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
              <div className="min-w-0 sm:text-right">
                <p className="text-[0.9rem] font-semibold text-[#1B4838]">
                  {t.publicRx.diagnosisLabel}
                </p>
                <p className="text-[1rem] font-bold text-[#0B2E22] break-words">
                  {result.diagnosis}
                </p>
              </div>
            )}
          </div>

          {/* Medicines: stacked cards below 768px, structured table on md+ */}
          <div className="space-y-3 min-w-0">
            <h2 className="text-[1.25rem] font-bold text-[#0B2E22]">
              {t.publicRx.medicinesTitle}
            </h2>

            {/* Mobile stacked cards (< 768px) */}
            <div className="md:hidden space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border-2 border-[#75B090] bg-[#FAFDFB] p-4 space-y-2 text-[#0B2E22] min-w-0"
                >
                  <p className="text-[1.1rem] font-bold break-words">
                    {item.medicine}
                  </p>
                  <dl className="space-y-1.5 text-[0.95rem]">
                    <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                      <dt className="font-semibold text-[#1B4838]">
                        {t.publicRx.colStrength}
                      </dt>
                      <dd className="font-semibold break-words">
                        {item.strength || "—"}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                      <dt className="font-semibold text-[#1B4838]">
                        {t.publicRx.colDose}
                      </dt>
                      <dd className="font-semibold break-words">
                        {item.dose || "—"}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                      <dt className="font-semibold text-[#1B4838]">
                        {t.publicRx.colFrequency}
                      </dt>
                      <dd className="font-semibold break-words">
                        {item.frequency || "—"}
                      </dd>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 border-t border-[#D5EDE0] pt-1.5">
                      <dt className="font-semibold text-[#1B4838]">
                        {t.publicRx.colDuration}
                      </dt>
                      <dd className="font-semibold break-words">
                        {item.duration || "—"}
                      </dd>
                    </div>
                    {item.instructions && (
                      <div className="border-t border-[#D5EDE0] pt-1.5 space-y-0.5">
                        <dt className="font-semibold text-[#1B4838]">
                          {t.publicRx.colInstructions}
                        </dt>
                        <dd className="break-words">{item.instructions}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>

            {/* Desktop table (768px+) */}
            <div className="hidden md:block rounded-xl border-2 border-[#75B090] overflow-x-auto">
              <table className="w-full text-left text-[0.95rem] border-collapse">
                <thead>
                  <tr className="bg-[#EAF6EF] text-[#0B2E22] font-bold">
                    <th className="px-4 py-3">{t.publicRx.colMedicine}</th>
                    <th className="px-4 py-3">{t.publicRx.colStrength}</th>
                    <th className="px-4 py-3">{t.publicRx.colDose}</th>
                    <th className="px-4 py-3">{t.publicRx.colFrequency}</th>
                    <th className="px-4 py-3">{t.publicRx.colDuration}</th>
                    <th className="px-4 py-3">{t.publicRx.colInstructions}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-[#B5DEC8] text-[#0B2E22]"
                    >
                      <td className="px-4 py-3 font-bold break-words">
                        {item.medicine}
                      </td>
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
            <div className="rounded-xl border-2 border-[#75B090] bg-[#EAF6EF] p-4 space-y-1">
              <p className="text-[0.95rem] font-bold text-[#0B2E22]">
                {t.publicRx.notesLabel}
              </p>
              <p className="text-[1rem] text-[#0B2E22] break-words">
                {result.notes}
              </p>
            </div>
          )}

          {/* Code128 barcode & Print */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t-2 border-[#B5DEC8] pt-5 min-w-0">
            <Code128Barcode value={rxPath} />

            <div className="no-print flex flex-col sm:flex-row flex-wrap gap-3">
              <BigButton type="button" onClick={() => window.print()}>
                <Printer aria-hidden="true" />
                <span>{t.publicRx.printButton}</span>
              </BigButton>
              <BigButton asChild variant="outline">
                <Link to="/scan">
                  <QrCode aria-hidden="true" />
                  <span>{t.publicRx.scanAnotherButton}</span>
                </Link>
              </BigButton>
            </div>
          </div>

          <p className="text-[0.95rem] text-[#1B4838] break-words">
            {t.publicRx.disclaimer}
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
