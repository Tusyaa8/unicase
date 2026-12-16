import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRightLeft,
  Building2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  ClipboardPlus,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  Hospital,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Pill,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useAccessibility } from "@/src/context/AccessibilityContext";
import { useTranslation } from "@/src/i18n/LanguageContext";
import { useRole, type UserRole } from "@/src/context/RoleContext";
import { useAuth } from "@/src/context/AuthContext";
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
  const { textSize, setTextSize } = useAccessibility();
  const { role } = useRole();
  const { user, profile, signOut } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const displayName =
    profile?.full_name?.trim() ||
    user?.email?.trim() ||
    t.nav.accountLabel;

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname, search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [accountMenuOpen]);

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    await signOut();
    navigate("/");
  };

  const getRoleNavItems = (activeRole: UserRole): NavItem[] => {
    if (!user) {
      return [
        {
          to: "/for-patients",
          label: t.nav.patient,
          icon: <UserRound className="size-4 shrink-0" aria-hidden="true" />,
        },
        {
          to: "/for-doctors",
          label: t.nav.doctors,
          icon: <Stethoscope className="size-4 shrink-0" aria-hidden="true" />,
        },
        {
          to: "/for-nurses",
          label: t.nav.nurse,
          icon: <ClipboardPlus className="size-4 shrink-0" aria-hidden="true" />,
        },
        {
          to: "/for-hospitals",
          label: t.nav.hospital,
          icon: <Building2 className="size-4 shrink-0" aria-hidden="true" />,
        },
        {
          to: "/scan",
          label: t.nav.scanPrescription,
          icon: <QrCode className="size-4 shrink-0" aria-hidden="true" />,
        },
      ];
    }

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
            to: "/app?tab=card",
            label: t.nav.myHealthCard,
            icon: <CreditCard className="size-4 shrink-0" aria-hidden="true" />,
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
            to: "/app/medicines",
            label: t.nav.medicines,
            icon: <Pill className="size-4 shrink-0" aria-hidden="true" />,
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
            label: t.nav.findPatient,
            icon: <Search className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor/patients",
            label: t.nav.doctorMyPatients,
            icon: <Users className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor/prescribe",
            label: t.nav.prescribe,
            icon: <Pill className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor/transfers",
            label: t.nav.transfers,
            icon: <ArrowRightLeft className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/doctor/hospitals",
            label: t.nav.myHospitals,
            icon: <Hospital className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      case "nurse":
        return [
          {
            to: "/nurse",
            label: t.nav.patients,
            icon: <Users className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/nurse/intake",
            label: t.nav.intake,
            icon: <ClipboardList className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      case "hospital_admin":
        return [
          {
            to: "/hospital",
            label: t.nav.dashboard,
            icon: <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/hospital/requests",
            label: t.nav.doctorRequests,
            icon: <UserCheck className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/hospital/doctors",
            label: t.nav.ourDoctors,
            icon: <Stethoscope className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/hospital/nurses",
            label: t.nav.nurses,
            icon: <ClipboardPlus className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/hospital/details",
            label: t.nav.hospitalDetails,
            icon: <Building2 className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      case "super_admin":
        return [
          {
            to: "/admin/doctors",
            label: t.nav.doctorChecks,
            icon: <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />,
          },
          {
            to: "/admin/hospital-applications",
            label: t.nav.hospitalApplications,
            icon: <ClipboardCheck className="size-4 shrink-0" aria-hidden="true" />,
          },
        ];
      default:
        return [];
    }
  };

  const navItems = getRoleNavItems(role);
  const currentFull = `${pathname}${search}`;

  const isActiveItem = (to: string) => {
    const params = new URLSearchParams(search);
    const tab = params.get("tab") || "home";

    if (to === "/app") {
      return pathname === "/app" && tab === "home";
    }
    if (to === "/app?tab=card") {
      return pathname === "/app" && tab === "card";
    }
    if (to === "/app/records") {
      return (
        pathname.startsWith("/app/records") ||
        pathname.startsWith("/app/upload") ||
        pathname.startsWith("/app/family-history") ||
        pathname.startsWith("/app/vitals")
      );
    }
    if (to === "/app?tab=share") {
      return (
        (pathname === "/app" && tab === "share") ||
        pathname === "/app/share" ||
        pathname === "/app/audit"
      );
    }
    if (to === "/app/medicines") {
      return pathname.startsWith("/app/medicines");
    }
    if (to === "/app?tab=help") {
      return pathname === "/app" && tab === "help";
    }
    if (to === "/doctor") {
      return (
        pathname === "/doctor" || pathname.startsWith("/doctor/patient/")
      );
    }
    if (to === "/nurse") {
      return pathname === "/nurse" || pathname.startsWith("/nurse/patient/");
    }
    if (to === "/hospital") {
      return pathname === "/hospital";
    }
    if (to === "/hospital/requests") {
      return (
        pathname === "/hospital/requests" ||
        pathname === "/admin/doctor-requests"
      );
    }
    if (to === "/hospital/doctors") {
      return (
        pathname === "/hospital/doctors" || pathname === "/admin/our-doctors"
      );
    }
    if (to === "/hospital/nurses") {
      return pathname === "/hospital/nurses" || pathname === "/admin/nurses";
    }
    if (to === "/hospital/details") {
      return (
        pathname === "/hospital/details" || pathname === "/admin/hospital"
      );
    }
    if (to === "/admin/hospital-applications") {
      return (
        pathname === "/admin/hospital-applications" ||
        pathname === "/admin/hospitals"
      );
    }
    return currentFull === to || pathname === to;
  };

  return (
    <header className="no-print sticky top-0 z-40 w-full bg-[#17724B] text-white border-b border-[#0B2E22]/25 pt-[env(safe-area-inset-top)]">
      {/* Main unified header bar */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap xl:flex-nowrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-2.5 min-w-0">
        {/* Left zone: UniCase home button + primary navigation */}
        <div className="flex items-center gap-5 xl:gap-7 min-w-0">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 shrink-0 rounded-xl px-1.5 py-1 font-medium text-white hover:bg-white/10 focus-visible:ring-white transition-colors"
          >
            <UniCaseBrandMark />
            <span className="font-[var(--font-display)] text-[1.15rem] font-semibold tracking-tight">
              {t.brand.name}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-5 min-w-0"
          >
            {navItems.map((item) => {
              const active = isActiveItem(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 py-2 text-[0.9rem] xl:text-[0.95rem] font-medium text-white whitespace-nowrap shrink-0 transition-opacity underline-offset-8",
                    active
                      ? "underline decoration-2 decoration-white"
                      : "opacity-90 hover:opacity-100 hover:underline decoration-white/80"
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Mobile Menu button (top-right on phones/tablets) */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-expanded={mobileMenuOpen}
          aria-label={t.nav.openMenu}
          className="lg:hidden inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white bg-white px-4 py-1.5 text-[0.9rem] font-medium text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer shrink-0"
        >
          <Menu className="size-5 shrink-0" aria-hidden="true" />
          <span>{t.nav.menuShort}</span>
        </button>

        {/* Right zone: Text-size, Language switch, and signed-in Account menu */}
        <div className="flex w-full lg:w-auto items-center justify-between lg:justify-end gap-2.5 pt-2 lg:pt-0 border-t border-white/15 lg:border-t-0 shrink-0 min-w-0">
          <div
            role="region"
            aria-label={t.accessibility.toolbarLabel}
            className="flex w-full lg:w-auto flex-wrap items-center justify-between lg:justify-end gap-2 min-w-0"
          >
            <div
              role="group"
              aria-label={t.accessibility.textSizeLabel}
              className="inline-flex items-center rounded-xl bg-[#0B2E22]/35 p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => setTextSize("sm")}
                aria-pressed={textSize === "sm"}
                aria-label={t.accessibility.decreaseText}
                className={cn(
                  "min-h-[36px] min-w-[36px] rounded-lg px-2 py-1 text-[0.8rem] font-medium transition-colors cursor-pointer",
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
                  "min-h-[36px] min-w-[36px] rounded-lg px-2 py-1 text-[0.85rem] font-medium transition-colors cursor-pointer",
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
                  "min-h-[36px] min-w-[36px] rounded-lg px-2 py-1 text-[0.95rem] font-medium transition-colors cursor-pointer",
                  textSize === "lg"
                    ? "bg-white text-[#0B2E22]"
                    : "text-white hover:bg-white/15"
                )}
              >
                A+
              </button>
            </div>

            <div
              role="group"
              aria-label={t.languageSwitch.label}
              className="inline-flex items-center rounded-xl bg-[#0B2E22]/35 p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
                className={cn(
                  "min-h-[36px] rounded-lg px-2.5 py-1 text-[0.8rem] font-medium whitespace-nowrap transition-colors cursor-pointer",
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
                  "min-h-[36px] rounded-lg px-2.5 py-1 text-[0.8rem] font-medium whitespace-nowrap transition-colors cursor-pointer",
                  language === "ta"
                    ? "bg-white text-[#0B2E22]"
                    : "text-white hover:bg-white/15"
                )}
              >
                {t.languageSwitch.tamil}
              </button>
            </div>
          </div>

          {user && (
            <div ref={accountMenuRef} className="hidden lg:block relative shrink-0">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="inline-flex min-h-[40px] max-w-[190px] items-center gap-2 rounded-xl border border-white bg-white px-3.5 py-1.5 text-[0.85rem] font-medium text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
              >
                <UserRound className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{displayName}</span>
                <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label={t.nav.accountLabel}
                  className="absolute right-0 mt-2 w-72 rounded-2xl border-2 border-[#0B2E22] bg-white p-4 text-[#0B2E22] shadow-lg z-50 space-y-4"
                >
                  <div className="border-b-2 border-[#D5EDE0] pb-3 min-w-0">
                    <p className="text-[0.8rem] font-medium text-[#1B4838]">
                      {t.nav.signedInAs}
                    </p>
                    <p className="text-[1rem] font-medium text-[#0B2E22] break-words">
                      {displayName}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[0.85rem] font-medium text-[#1B4838]">
                      {t.languageSwitch.label}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setLanguage("en")}
                        aria-pressed={language === "en"}
                        className={cn(
                          "min-h-[48px] rounded-xl border-2 px-3 py-2 text-[0.9rem] font-medium cursor-pointer",
                          language === "en"
                            ? "border-[#17724B] bg-[#17724B] text-white"
                            : "border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                        )}
                      >
                        {t.languageSwitch.english}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage("ta")}
                        aria-pressed={language === "ta"}
                        className={cn(
                          "min-h-[48px] rounded-xl border-2 px-3 py-2 text-[0.9rem] font-medium cursor-pointer",
                          language === "ta"
                            ? "border-[#17724B] bg-[#17724B] text-white"
                            : "border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                        )}
                      >
                        {t.languageSwitch.tamil}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B2E22] bg-white px-4 py-2.5 text-[0.95rem] font-medium text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
                  >
                    <LogOut className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t.nav.signOut}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full-screen mobile menu overlay */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="lg:hidden fixed inset-0 z-50 flex flex-col bg-white text-[#0B2E22] overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-[#76B292] bg-[#17724B] px-4 py-3 text-white">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 font-medium text-white"
            >
              <UniCaseBrandMark />
              <span className="font-[var(--font-display)] text-[1.15rem] font-medium">
                {t.brand.name}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label={t.nav.closeMenu}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-white bg-white px-4 py-2 text-[0.95rem] font-medium text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
            >
              <X className="size-5 shrink-0" aria-hidden="true" />
              <span>{t.nav.closeShort}</span>
            </button>
          </div>

          <nav
            aria-label="Mobile full-screen links"
            className="flex-1 flex flex-col gap-3 p-4 sm:p-6"
          >
            {navItems.map((item) => {
              const active = isActiveItem(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[56px] items-center gap-3 rounded-xl border-2 px-4 py-3 text-[1.05rem] font-medium transition-colors",
                    active
                      ? "border-[#17724B] bg-[#D5EDE0] text-[#0B2E22]"
                      : "border-[#76B292] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                  )}
                >
                  {item.icon}
                  <span className="break-words">{item.label}</span>
                </Link>
              );
            })}

            {!user ? (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-[#17724B] bg-[#17724B] px-5 py-3 text-[1.05rem] font-medium text-white hover:bg-[#125B3C]"
              >
                <LogIn className="size-5 shrink-0" aria-hidden="true" />
                <span>{t.nav.signIn}</span>
              </Link>
            ) : (
              <div className="mt-4 space-y-4 border-t-2 border-[#D5EDE0] pt-5">
                <div className="space-y-1">
                  <p className="text-[0.85rem] font-medium text-[#1B4838]">
                    {t.nav.signedInAs}
                  </p>
                  <p className="text-[1.05rem] font-medium text-[#0B2E22] break-words">
                    {displayName}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-[0.85rem] font-medium text-[#1B4838]">
                    {t.languageSwitch.label}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setLanguage("en")}
                      aria-pressed={language === "en"}
                      className={cn(
                        "min-h-[52px] rounded-xl border-2 px-4 py-2.5 text-[0.95rem] font-medium cursor-pointer",
                        language === "en"
                          ? "border-[#17724B] bg-[#17724B] text-white"
                          : "border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                      )}
                    >
                      {t.languageSwitch.english}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage("ta")}
                      aria-pressed={language === "ta"}
                      className={cn(
                        "min-h-[52px] rounded-xl border-2 px-4 py-2.5 text-[0.95rem] font-medium cursor-pointer",
                        language === "ta"
                          ? "border-[#17724B] bg-[#17724B] text-white"
                          : "border-[#5C9D7B] bg-white text-[#0B2E22] hover:bg-[#E3F2EA]"
                      )}
                    >
                      {t.languageSwitch.tamil}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B2E22] bg-white px-5 py-3 text-[1.05rem] font-medium text-[#0B2E22] hover:bg-[#E3F2EA] cursor-pointer"
                >
                  <LogOut className="size-5 shrink-0" aria-hidden="true" />
                  <span>{t.nav.signOut}</span>
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
