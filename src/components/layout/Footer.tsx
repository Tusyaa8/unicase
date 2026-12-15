import { Link } from "react-router-dom";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { cn } from "@/src/lib/utils";

export function Footer() {
  const { language, setLanguage, t } = useTranslation();

  return (
    <footer className="no-print border-t-2 border-[#76B292] bg-white text-[#0B2E22] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-4 min-w-0">
          <div className="flex flex-wrap items-center gap-6 min-w-0">
            <Link
              to="/privacy"
              className="inline-flex min-h-[48px] items-center text-[1rem] font-medium text-[#17724B] hover:underline underline-offset-4"
            >
              {t.nav.privacy}
            </Link>
            <Link
              to="/help"
              className="inline-flex min-h-[48px] items-center text-[1rem] font-medium text-[#17724B] hover:underline underline-offset-4"
            >
              {t.nav.help}
            </Link>
          </div>

          <div
            role="group"
            aria-label={t.languageSwitch.label}
            className="inline-flex items-center rounded-xl border-2 border-[#5C9D7B] bg-[#F1F8F4] p-1"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
              className={cn(
                "min-h-[44px] rounded-lg px-3.5 py-1.5 text-[0.9rem] font-medium transition-colors cursor-pointer",
                language === "en"
                  ? "bg-[#17724B] text-white"
                  : "text-[#0B2E22] hover:bg-[#D5EDE0]"
              )}
            >
              {t.languageSwitch.english}
            </button>
            <button
              type="button"
              onClick={() => setLanguage("ta")}
              aria-pressed={language === "ta"}
              className={cn(
                "min-h-[44px] rounded-lg px-3.5 py-1.5 text-[0.9rem] font-medium transition-colors cursor-pointer",
                language === "ta"
                  ? "bg-[#17724B] text-white"
                  : "text-[#0B2E22] hover:bg-[#D5EDE0]"
              )}
            >
              {t.languageSwitch.tamil}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
