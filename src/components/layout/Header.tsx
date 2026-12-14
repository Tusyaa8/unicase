import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightLeft,
  Bell,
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
  );
}

export function Header() {
  const { language, setLanguage, t } = useTranslation();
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
            icon: <Home className="size-4" aria-hidden="true" />,
          },
          {
            to: "/app/records",
            label: t.nav.myRecords,
            icon: <FileText className="size-4" aria-hidden="true" />,
          },
          {
            to: "/app?tab=share",
            label: t.nav.share,
            icon: <Share2 className="size-4" aria-hidden="true" />,
          },
          {
            to: "/app?tab=help",
            label: t.nav.help,
            icon: <HelpCircle className="size-4" aria-hidden="true" />,
          },
        ];
      case "doctor":
        return [
          {
            to: "/doctor",
            label: t.nav.searchPatient,
            icon: <Search className="size-4" aria-hidden="true" />,
          },
          {
            to: "/scan",
            label: t.nav.scanQr,
            icon: <QrCode className="size-4" aria-hidden="true" />,
          },
          {
            to: "/doctor/transfers",
            label: t.nav.transfers,
            icon: <ArrowRightLeft className="size-4" aria-hidden="true" />,
          },
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4" aria-hidden="true" />,
          },
        ];
      case "nurse":
        return [
          {
            to: "/nurse",
            label: t.nav.waitingList,
            icon: <Users className="size-4" aria-hidden="true" />,
          },
          {
            to: "/scan",
            label: t.nav.scanQr,
            icon: <QrCode className="size-4" aria-hidden="true" />,
          },
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4" aria-hidden="true" />,
          },
        ];
      case "hospital_admin":
      case "super_admin":
        return [
          {
            to: "/admin",
            label: t.nav.staff,
            icon: <ShieldCheck className="size-4" aria-hidden="true" />,
          },
          {
            to: "/doctor",
            label: t.nav.forDoctors,
            icon: <Stethoscope className="size-4" aria-hidden="true" />,
          },
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4" aria-hidden="true" />,
          },
        ];
      default:
        return [
          {
            to: "/",
            label: t.nav.home,
            icon: <Home className="size-4" aria-hidden="true" />,
          },
          {
            to: "/register",
            label: t.nav.register,
            icon: <UserPlus className="size-4" aria-hidden="true" />,
          },
          {
            to: "/scan",
            label: t.nav.scanQr,
            icon: <QrCode className="size-4" aria-hidden="true" />,
          },
          {
            to: "/doctor",
            label: t.nav.forDoctors,
            icon: <Stethoscope className="size-4" aria-hidden="true" />,
          },
          {
            to: "/login",
            label: t.nav.signIn,
            icon: <LogIn className="size-4" aria-hidden="true" />,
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
    <header className="no-print sticky top-0 z-40 w-full bg-[#1F8A5B] text-white border-b border-[#187049]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        {/* Zone 1: Brand mark */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-xl px-1 py-1 font-semibold text-white hover:opacity-95 focus-visible:ring-white"
        >
          <UniCaseBrandMark />
          <span className="font-[var(--font-display)] text-xl font-bold tracking-tight">
            {t.brand.name}
          </span>
        </Link>

        {/* Zone 2: Role-aware desktop nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const active = isActiveItem(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "inline-flex items-center gap-2 whitespace-nowrap shrink-0 py-2 text-base font-semibold text-white transition-opacity underline-offset-8",
                  active
                    ? "underline decoration-2 decoration-white"
                    : "opacity-90 hover:opacity-100 hover:underline decoration-white/70"
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Notification bell + Language switch + optional Sign Out + mobile menu toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user && (
            <Link
              to={role === "doctor" ? "/doctor/transfers" : "/app/notifications"}
              aria-label={
                unreadCount > 0
                  ? `${t.notifications.bellLabel} (${unreadCount})`
                  : t.notifications.bellLabel
              }
              className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#166643] text-white hover:bg-[#145839] transition-colors"
            >
              <Bell className="size-5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex min-w-[20px] h-5 items-center justify-center rounded-full bg-[#C23B22] px-1.5 text-xs font-bold text-white tabular-nums">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
          )}

          <div
            role="group"
            aria-label={t.languageSwitch.label}
            className="inline-flex items-center rounded-xl bg-[#166643] p-1"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
              className={cn(
                "min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer",
                language === "en"
                  ? "bg-white text-[#0F3D2E]"
                  : "text-white hover:bg-[#1F8A5B]"
              )}
            >
              {t.languageSwitch.english}
            </button>
            <button
              type="button"
              onClick={() => setLanguage("ta")}
              aria-pressed={language === "ta"}
              className={cn(
                "min-h-[40px] rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer",
                language === "ta"
                  ? "bg-white text-[#0F3D2E]"
                  : "text-white hover:bg-[#1F8A5B]"
              )}
            >
              {t.languageSwitch.tamil}
            </button>
          </div>

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-sm font-semibold text-[#0F3D2E] hover:bg-[#EAF6EF] whitespace-nowrap cursor-pointer"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>{t.nav.signOut}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="md:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white hover:bg-[#187049] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="size-6" aria-hidden="true" />
            ) : (
              <Menu className="size-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#187049] bg-white text-[#0F3D2E] px-4 py-3 shadow-sm"
        >
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active = isActiveItem(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-2.5 text-base font-semibold transition-colors",
                    active
                      ? "bg-[#CFEBDD] text-[#0F3D2E]"
                      : "text-[#0F3D2E] hover:bg-[#EAF6EF]"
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
                className="flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-2.5 text-base font-semibold text-[#0F3D2E] hover:bg-[#EAF6EF] text-left cursor-pointer"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
