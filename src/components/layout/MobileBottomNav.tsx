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
      active: pathname === "/app" && tab === "home",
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
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#B8DEC9] bg-white"
    >
      <div className="grid grid-cols-4 items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-center transition-colors",
                item.active
                  ? "bg-[#CFEBDD] text-[#0F3D2E] font-bold"
                  : "text-[#0F3D2E] hover:bg-[#EAF6EF] font-medium"
              )}
            >
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  item.active ? "text-[#1F8A5B]" : "text-[#0F3D2E]"
                )}
                aria-hidden="true"
              />
              <span className="text-[12px] leading-tight whitespace-nowrap truncate max-w-full">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
