import { Link } from "react-router-dom";
import { useTranslation } from "@/src/i18n/LanguageContext";

export function Footer() {
  const { t } = useTranslation();

  const routeLinks = [
    { to: "/", label: t.nav.home },
    { to: "/register", label: t.nav.register },
    { to: "/login", label: t.nav.signIn },
    { to: "/app", label: t.healthCard.pageTitle },
    { to: "/app/records", label: t.records.pageTitle },
    { to: "/app/upload", label: t.records.addReportButton },
    { to: "/doctor", label: t.pages.doctor.title },
    { to: "/nurse", label: t.pages.nurse.title },
    { to: "/admin", label: t.pages.admin.title },
    { to: "/scan", label: t.nav.scanQr },
  ];

  return (
    <footer className="no-print border-t border-[#B8DEC9] bg-white text-[#0F3D2E]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <p className="font-[var(--font-display)] text-lg font-bold text-[#0F3D2E]">
              {t.brand.name}
            </p>
            <p className="text-base text-[#2A5C4A]">{t.landing.footerNote}</p>
          </div>
        </div>

        <div className="border-t border-[#CFEBDD] pt-6">
          <p className="text-sm font-semibold text-[#2A5C4A] mb-3">
            {t.landing.footerRoutesTitle}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {routeLinks.map((route) => (
              <Link
                key={route.to}
                to={route.to}
                className="inline-flex min-h-[44px] items-center text-base font-medium text-[#1F8A5B] hover:underline underline-offset-4 whitespace-nowrap"
              >
                {route.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
