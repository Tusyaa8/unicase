import { Link } from "react-router-dom";
import { useTranslation } from "@/src/i18n/LanguageContext";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="no-print border-t border-[#76B292] bg-white text-[#0B2E22] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
          <p className="text-[0.95rem] font-normal text-[#1B4838] break-words">
            {t.brand.name} — {t.brand.tagline}
          </p>

          <div className="flex flex-wrap items-center gap-6 min-w-0">
            <Link
              to="/privacy"
              className="inline-flex min-h-[44px] items-center text-[0.95rem] font-medium text-[#17724B] hover:underline underline-offset-4"
            >
              {t.nav.privacy}
            </Link>
            <Link
              to="/help"
              className="inline-flex min-h-[44px] items-center text-[0.95rem] font-medium text-[#17724B] hover:underline underline-offset-4"
            >
              {t.nav.help}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
