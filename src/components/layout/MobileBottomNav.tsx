import { Link, useLocation } from "react-router-dom";
import { FileText, HelpCircle, Home, Share2 } from "lucide-react";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { cn } from "@/src/lib/utils";

export function MobileBottomNav() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  const tab = params.get("tab") || "home";

  const isRecordsArea =
    pathname.startsWith("/app/records") ||
    pathname.startsWith("/app/upload") ||
    pathname.startsWith("/app/family-history") ||
    pathname.startsWith("/app/vitals") ||
    (pathname === "/app" && tab === "records");

  const items = [
    {
      id: "home",
      to: "/app",
      label: t.nav.home,
      icon: Home,
      active: pathname === "/app" && (tab === "home" || tab === "card"),
    },
    {
      id: "records",
      to: "/app/records",
      label: t.nav.myRecords,
      icon: FileText,
      active: isRecordsArea,
    },
    {
      id: "share",
      to: "/app?tab=share",
      label: t.nav.share,
      icon: Share2,
      active:
        (pathname === "/app" && tab === "share") ||
        pathname === "/app/share" ||
        pathname === "/app/audit",
    },
    {
      id: "help",
      to: "/app?tab=help",
      label: t.nav.help,
      icon: HelpCircle,
      active: pathname === "/app" && tab === "help",
    },
  ];

  return (
    <nav
      aria-label="Patient mobile navigation"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 border-t-2 border-[#76B292] bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 items-stretch min-w-0">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex min-h-[60px] min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-center transition-colors",
                item.active
                  ? "bg-[#D5EDE0] text-[#0B2E22] font-semibold"
                  : "text-[#0B2E22] hover:bg-[#E3F2EA] font-normal"
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  item.active ? "text-[#17724B]" : "text-[#0B2E22]"
                )}
                aria-hidden="true"
              />
              <span className="text-[0.7rem] leading-tight break-words max-w-full">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
