import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightLeft,
  Bell,
  Contrast,
  FileText,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Menu,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAccessibility } from "@/src/context/AccessibilityContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { useRole, type UserRole } from "@/src/context/RoleContext";
import { useAuth } from "@/src/context/AuthContext";
import { NOTIFICATIONS_UPDATED_EVENT } from "@/src/lib/notifications";
import { supabase } from "@/src/lib/supabase";
import { cn } from "@/src/lib/utils";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

function UniCaseBrandMark() {
  return (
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
  );
}

export function Header() {
  const { language, setLanguage, t } = useTranslation();
  const { textSize, setTextSize, highContrast, toggleHighContrast } =
    useAccessibility();
  const { role } = useRole();
  const { user, signOut } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = useCallback(async () => {
    if (!supabase || !user) {
      setUnreadCount(0);
      return;
    }
    const { count, error } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("read_at", null);
    if (!error && typeof count === "number") {
      setUnreadCount(count);
    }
  }, [user]);

  useEffect(() => {
    void loadUnreadCount();
  }, [loadUnreadCount, pathname, search]);

  useEffect(() => {
    if (!user || !supabase) return;
    const onUpdated = () => {
      void loadUnreadCount();
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
    const intervalId = window.setInterval(() => {
      void loadUnreadCount();
    }, 30000);
    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
      window.clearInterval(intervalId);
    };
  }, [user, loadUnreadCount]);

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate("/");
  };

  const getRoleNavItems = (activeRole: UserRole): NavItem[] => {
    switch (activeRole) {
      case "patient":
      case "guardian":
        return [
          {
            to: "/app",
            label: t.nav.home,
            icon: <Home className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/app/records",
            label: t.nav.myRecords,
            icon: <FileText className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/app?tab=share",
            label: t.nav.share,
            icon: <Share2 className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/app?tab=help",
            label: t.nav.help,
            icon: <HelpCircle className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      case "doctor":
        return [
          {
            to: "/doctor",
            label: t.nav.searchPatient,
            icon: <Search className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/scan",
            label: t.nav.scanQr,
            icon: <QrCode className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor/transfers",
            label: t.nav.transfers,
            icon: <ArrowRightLeft className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      case "nurse":
        return [
          {
            to: "/nurse",
            label: t.nav.waitingList,
            icon: <Users className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/scan",
            label: t.nav.scanQr,
            icon: <QrCode className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      case "hospital_admin":
      case "super_admin":
        return [
          {
            to: "/admin",
            label: t.nav.staff,
            icon: <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor",
            label: t.nav.forDoctors,
            icon: <Stethoscope className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      default:
        return [
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/register",
            label: t.nav.register,
            icon: <UserPlus className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/scan",
            label: t.nav.scanQr,
            icon: <QrCode className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor",
            label: t.nav.forDoctors,
            icon: <Stethoscope className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/login",
            label: t.nav.signIn,
            icon: <LogIn className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
    }
  };

  const navItems = getRoleNavItems(role);
  const currentFull = `${pathname}${search}`;

  const isActiveItem = (to: string) => {
    if (to === "/app" && pathname === "/app" && !search) return true;
    if (
      to === "/app/records" &&
      (pathname.startsWith("/app/records") ||
        pathname.startsWith("/app/upload") ||
        pathname.startsWith("/app/family-history") ||
        pathname.startsWith("/app/vitals"))
    ) {
      return true;
    }
    if (
      to === "/app?tab=share" &&
      (pathname === "/app/share" || pathname === "/app/audit")
    ) {
      return true;
    }
    if (to === "/doctor/transfers" && pathname === "/doctor/transfers") {
      return true;
    }
    if (
      to === "/doctor" &&
      pathname.startsWith("/doctor") &&
      pathname !== "/doctor/transfers"
    ) {
      return true;
    }
    if (to === "/nurse" && pathname.startsWith("/nurse")) {
      return true;
    }
    return currentFull === to;
  };

  return (
    <header className="no-print sticky top-0 z-40 w-full bg-[#17724B] text-white border-b-2 border-[#0B2E22]/25 pt-[env(safe-area-inset-top)]">
      {/* Reading comfort bar: A- A A+, High contrast, Language */}
      <div
        role="region"
        aria-label={t.accessibility.toolbarLabel}
        className="border-b border-white/20 bg-[#11593A]"
      >
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {/* A- A A+ text-size control */}
            <div
              role="group"
              aria-label={t.accessibility.textSizeLabel}
              className="inline-flex items-center rounded-xl bg-[#0B2E22]/45 p-1"
            >
              <button
                type="button"
                onClick={() => setTextSize("sm")}
                aria-pressed={textSize === "sm"}
                aria-label={t.accessibility.decreaseText}
                className={cn(
                  "min-h-[40px] min-w-[44px] rounded-lg px-2.5 py-1 text-[0.8rem] font-bold transition-colors cursor-pointer",
                  textSize === "sm"
                    ? "bg-white text-[#0B2E22]"
                    : "text-white hover:bg-white/15"
                )}
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setTextSize("md")}
                aria-pressed={textSize === "md"}
                aria-label={t.accessibility.normalText}
                className={cn(
                  "min-h-[40px] min-w-[44px] rounded-lg px-2.5 py-1 text-[0.85rem] font-bold transition-colors cursor-pointer",
                  textSize === "md"
                    ? "bg-white text-[#0B2E22]"
                    : "text-white hover:bg-white/15"
                )}
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setTextSize("lg")}
                aria-pressed={textSize === "lg"}
                aria-label={t.accessibility.increaseText}
                className={cn(
                  "min-h-[40px] min-w-[44px] rounded-lg px-2.5 py-1 text-[0.95rem] font-bold transition-colors cursor-pointer",
                  textSize === "lg"
                    ? "bg-white text-[#0B2E22]"
                    : "text-white hover:bg-white/15"
                )}
              >
                A+
              </button>
            </div>

            {/* High contrast switch */}
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={toggleHighContrast}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-[0.8rem] font-bold transition-colors cursor-pointer",
                highContrast
                  ? "border-white bg-white text-[#000000]"
                  : "border-white/50 bg-[#0B2E22]/35 text-white hover:bg-white/15"
              )}
            >
              <Contrast className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.accessibility.highContrast}</span>
            </button>
          </div>

          {/* Language switch */}
          <div
            role="group"
            aria-label={t.languageSwitch.label}
            className="inline-flex items-center rounded-xl bg-[#0B2E22]/45 p-1"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
              className={cn(
                "min-h-[40px] rounded-lg px-3 py-1 text-[0.8rem] font-bold transition-colors cursor-pointer",
                language === "en"
                  ? "bg-white text-[#0B2E22]"
                  : "text-white hover:bg-white/15"
              )}
            >
              {t.languageSwitch.english}
            </button>
            <button
              type="button"
              onClick={() => setLanguage("ta")}
              aria-pressed={language === "ta"}
              className={cn(
                "min-h-[40px] rounded-lg px-3 py-1 text-[0.8rem] font-bold transition-colors cursor-pointer",
                language === "ta"
                  ? "bg-white text-[#0B2E22]"
                  : "text-white hover:bg-white/15"
              )}
            >
              {t.languageSwitch.tamil}
            </button>
          </div>
        </div>
      </div>

      {/* Main header bar */}
      <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 min-w-0">
        {/* Zone 1: Brand mark */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 shrink-0 rounded-xl px-1 py-1 font-bold text-white hover:opacity-95 focus-visible:ring-white"
        >
          <UniCaseBrandMark />
          <span className="font-[var(--font-display)] text-[1.1rem] font-bold tracking-tight">
            {t.brand.name}
          </span>
        </Link>

        {/* Zone 2: Role-aware desktop nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex flex-wrap items-center gap-5 min-w-0"
        >
          {navItems.map((item) => {
            const active = isActiveItem(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "inline-flex items-center gap-1.5 py-2 text-[0.9rem] font-bold text-white transition-opacity underline-offset-8",
                  active
                    ? "underline decoration-2 decoration-white"
                    : "opacity-95 hover:opacity-100 hover:underline decoration-white/80"
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Alerts (icon + word), optional Sign Out, Menu toggle (icon + word) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user && (
            <Link
              to={role === "doctor" ? "/doctor/transfers" : "/app/notifications"}
              aria-label={
                unreadCount > 0
                  ? `${t.notifications.bellLabel} (${unreadCount})`
                  : t.notifications.bellLabel
              }
              className="relative inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-white/40 bg-[#0B2E22]/35 px-3 py-2 text-[0.85rem] font-bold text-white hover:bg-[#0B2E22]/55 transition-colors"
            >
              <Bell className="size-5 shrink-0" aria-hidden="true" />
              <span>{t.nav.alerts}</span>
              {unreadCount > 0 && (
                <span className="inline-flex min-w-[24px] h-6 items-center justify-center rounded-full bg-[#B5301B] px-1.5 text-[0.75rem] font-bold text-white tabular-nums">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          )}

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="hidden md:inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-white bg-white px-3.5 py-2 text-[0.85rem] font-bold text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.signOut}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="md:hidden inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-white/60 bg-[#0B2E22]/35 px-3 py-2 text-[0.85rem] font-bold text-white hover:bg-[#0B2E22]/55 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="size-5 shrink-0" aria-hidden="true" />
            ) : (
              <Menu className="size-5 shrink-0" aria-hidden="true" />
            )}
            <span>{mobileMenuOpen ? t.nav.closeShort : t.nav.menuShort}</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t-2 border-[#0B2E22]/20 bg-white text-[#0B2E22] px-4 py-3 shadow-sm"
        >
          <div className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = isActiveItem(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex min-h-[56px] items-center gap-3 rounded-xl border-2 px-4 py-3 text-[1rem] font-bold transition-colors",
                    active
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-transparent text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[56px] items-center gap-3 rounded-xl border-2 border-[#5C9D7B] bg-white px-4 py-3 text-[1rem] font-bold text-[#0B2E22] hover:bg-[#E3F2EA] text-left cursor-pointer"
              >
                <LogOut className="size-5 shrink-0" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
