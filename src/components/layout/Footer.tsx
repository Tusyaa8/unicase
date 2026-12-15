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
    <footer className="no-print border-t-2 border-[#76B292] bg-white text-[#0B2E22] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 py-8 space-y-6 min-w-0">
        <div className="space-y-1 min-w-0">
          <p className="font-[var(--font-display)] text-[1.15rem] font-bold text-[#0B2E22]">
            {t.brand.name}
          </p>
          <p className="text-[1rem] text-[#1B4838]">{t.landing.footerNote}</p>
        </div>

        <div className="border-t border-[#76B292] pt-5 min-w-0">
          <p className="text-[0.95rem] font-bold text-[#1B4838] mb-3">
            {t.landing.footerRoutesTitle}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0">
            {routeLinks.map((route) => (
              <Link
                key={route.to}
                to={route.to}
                className="inline-flex min-h-[48px] items-center text-[0.95rem] font-bold text-[#17724B] hover:underline underline-offset-4 break-words"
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
