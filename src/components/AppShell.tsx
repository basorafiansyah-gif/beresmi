"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ClipboardList,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
  UserPlus,
  WifiOff,
  Wrench,
} from "lucide-react";
import { isAdminRole, type UserRole } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useOnlineStatus } from "./PwaProvider";
import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";

function getRoleDisplayLabel(role: UserRole): string {
  if (isAdminRole(role)) return "Admin";
  if (role === "provider") return "Mitra";
  return "Customer";
}

interface NavTabItem {
  id: string;
  href: string;
  label: string;
  active: boolean;
  icon: "home" | "history" | "profile" | "dashboard" | "admin";
  showPendingDot?: boolean;
}

function TabIcon({
  icon,
  className,
}: {
  icon: NavTabItem["icon"];
  className?: string;
}) {
  if (icon === "dashboard") {
    return <LayoutDashboard className={className} aria-hidden="true" />;
  }
  if (icon === "admin") {
    return <ShieldCheck className={className} aria-hidden="true" />;
  }
  if (icon === "history") {
    return <ClipboardList className={className} aria-hidden="true" />;
  }
  if (icon === "profile") {
    return <User className={className} aria-hidden="true" />;
  }
  return <Compass className={className} aria-hidden="true" />;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, loggingOut } = useAuth();
  const isOnline = useOnlineStatus();

  const isAdmin = isAdminRole(user?.role);
  const isProvider = user?.role === "provider";

  const providerPath = user?.has_provider_profile
    ? "/provider/dashboard"
    : "/onboarding/provider";

  const isHomeActive = pathname === "/";
  const isHistoryActive = pathname === "/history";
  const isProfileActive = pathname === "/profile";
  const isProviderActive =
    pathname.startsWith("/provider/dashboard") ||
    pathname.startsWith("/onboarding/provider");
  const isAdminActive = pathname === "/admin";

  // Exactly 3 primary navigation tabs per role (desktop & mobile)
  const navTabs: NavTabItem[] = isAdmin
    ? [
        {
          id: "admin",
          href: "/admin",
          label: "Panel Admin",
          active: isAdminActive,
          icon: "admin",
        },
        {
          id: "home",
          href: "/",
          label: "Beranda",
          active: isHomeActive,
          icon: "home",
        },
        {
          id: "profile",
          href: "/profile",
          label: "Profil",
          active: isProfileActive,
          icon: "profile",
        },
      ]
    : isProvider
      ? [
          {
            id: "dashboard",
            href: providerPath,
            label: "Dashboard",
            active: isProviderActive,
            icon: "dashboard",
            showPendingDot: user?.provider_status === "pending",
          },
          {
            id: "history",
            href: "/history",
            label: "Riwayat",
            active: isHistoryActive,
            icon: "history",
          },
          {
            id: "profile",
            href: "/profile",
            label: "Profil",
            active: isProfileActive,
            icon: "profile",
          },
        ]
      : [
          {
            id: "home",
            href: "/",
            label: "Beranda",
            active: isHomeActive,
            icon: "home",
          },
          {
            id: "history",
            href: "/history",
            label: "Riwayat",
            active: isHistoryActive,
            icon: "history",
          },
          {
            id: "profile",
            href: "/profile",
            label: "Profil",
            active: isProfileActive,
            icon: "profile",
          },
        ];

  const navLinkClass = (active: boolean) =>
    `relative inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
      active
        ? "text-[#047857]"
        : "text-[#475569] hover:bg-[#F0FDF4] hover:text-[#047857]"
    }`;

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#F8FAFC] text-[#0F172A]">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#047857] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg"
          >
            Lewati ke konten utama
          </a>

          <header className="sticky top-0 z-40 border-b border-[#E2E8F0]/90 bg-white/95 pt-[env(safe-area-inset-top)] shadow-[0_1px_3px_rgba(15,23,42,0.03)] backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:h-16">
              <Link
                href="/"
                className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] sm:gap-2.5 sm:pr-2"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-white shadow-sm shadow-[#047857]/25 sm:h-10 sm:w-10">
                  <Wrench
                    className="h-[18px] w-[18px] sm:h-5 sm:w-5"
                    aria-hidden="true"
                  />
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="font-heading text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
                    Beresmi
                  </span>
                  <span className="truncate text-[11px] font-medium text-[#64748B] sm:text-xs">
                    Makassar • Maros • Gowa
                  </span>
                </span>
              </Link>

              {/* Desktop / Tablet 3-Tab Navigation */}
              <nav
                className="hidden items-center gap-1.5 md:flex"
                aria-label="Navigasi utama"
              >
                {navTabs.map((tab) => (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    className={navLinkClass(tab.active)}
                  >
                    {tab.active && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]"
                      />
                    )}
                    <TabIcon
                      icon={tab.icon}
                      className="relative z-10 h-4 w-4"
                    />
                    <span className="relative z-10">{tab.label}</span>
                    {tab.showPendingDot && (
                      <span
                        title="Menunggu verifikasi Admin"
                        className="relative z-10 h-2 w-2 rounded-full bg-[#EA580C]"
                      />
                    )}
                  </Link>
                ))}

                <div
                  className="mx-1.5 h-6 w-px bg-[#E2E8F0]"
                  aria-hidden="true"
                />

                {user ? (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/profile"
                      className="flex min-h-[40px] items-center gap-2 rounded-full border border-[#D1FAE5] bg-[#F0FDF4] py-1 pl-3 pr-2 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#ECFDF5]"
                    >
                      <span className="max-w-[140px] truncate">
                        {user.full_name}
                      </span>
                      <span className="rounded-full bg-[#047857] px-2 py-0.5 text-xs font-bold text-white">
                        {getRoleDisplayLabel(user.role)}
                      </span>
                    </Link>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={logout}
                      disabled={loggingOut}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-semibold text-[#475569] transition-colors hover:border-[#FECACA] hover:bg-[#FEE2E2] hover:text-[#B91C1C] disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Keluar
                    </motion.button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/login"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Masuk
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Daftar
                    </Link>
                  </div>
                )}
              </nav>

              {/* Mobile Clean Top Right: Single Masuk button when logged out; compact Profile pill when logged in */}
              <div className="flex shrink-0 items-center md:hidden">
                {user ? (
                  <Link
                    href="/profile"
                    className="inline-flex min-h-[40px] max-w-[165px] items-center gap-1.5 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] py-1 pl-2.5 pr-3 text-xs font-semibold text-[#047857] transition-colors active:bg-[#D1FAE5]"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                      aria-hidden="true"
                    />
                    <span className="truncate">{user.full_name}</span>
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#047857] px-4 py-2 text-xs font-bold text-white shadow-sm shadow-[#047857]/20 transition-colors active:bg-[#065F46]"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    Masuk
                  </Link>
                )}
              </div>
            </div>

            {/* Offline State Banner */}
            <AnimatePresence initial={false}>
              {!isOnline && (
                <motion.div
                  role="status"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={STATE_TRANSITION}
                  className="border-t border-[#FDE68A] bg-[#FEF3C7] px-4 py-2 text-xs font-medium text-[#92400E]"
                >
                  <div className="mx-auto flex max-w-6xl items-center gap-2">
                    <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Anda sedang offline. Sambungkan internet untuk menjalankan dispatch real-time dan chat.
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </header>

          <main
            id="main-content"
            className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-4 pb-[calc(6.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 md:py-8 md:pb-14"
          >
            {children}
          </main>

          {/* Compact Desktop Footer */}
          <footer className="hidden border-t border-[#E2E8F0] bg-white md:block">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-[#64748B]">
              <div className="flex items-center gap-2.5">
                <span className="font-heading font-bold text-[#0F172A]">
                  Beresmi
                </span>
                <span aria-hidden="true">•</span>
                <span>
                  Platform jasa lokal terverifikasi untuk Makassar, Maros, dan Gowa
                </span>
              </div>
              <div className="flex items-center gap-4">
                <Link
                  href="/"
                  className="font-medium text-[#475569] transition-colors hover:text-[#047857]"
                >
                  Beranda
                </Link>
                {!user && (
                  <Link
                    href="/register?role=provider"
                    className="font-semibold text-[#047857] transition-colors hover:underline"
                  >
                    Daftar Penyedia Jasa
                  </Link>
                )}
                <Link
                  href="/profile"
                  className="font-medium text-[#475569] transition-colors hover:text-[#047857]"
                >
                  Profil
                </Link>
              </div>
            </div>
          </footer>

          {/* Mobile Clean 3-Tab Bottom Navigation Bar (< 768px) */}
          <nav
            className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0]/90 bg-white/95 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1 shadow-[0_-4px_16px_rgba(15,23,42,0.05)] backdrop-blur-md md:hidden"
            aria-label="Navigasi bawah mobile"
          >
            <div className="mx-auto grid max-w-md grid-cols-3 gap-1">
              {navTabs.map((tab) => (
                <Link
                  key={tab.id}
                  href={tab.href}
                  aria-current={tab.active ? "page" : undefined}
                  className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs font-semibold transition-colors ${
                    tab.active
                      ? "text-[#047857]"
                      : "text-[#64748B] active:text-[#0F172A]"
                  }`}
                >
                  {tab.active && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-x-6 -top-1 h-[3px] rounded-b-full bg-[#047857]"
                    />
                  )}
                  <span
                    className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      tab.active ? "bg-[#ECFDF5]" : "bg-transparent"
                    }`}
                  >
                    <TabIcon icon={tab.icon} className="h-5 w-5" />
                    {tab.showPendingDot && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2.5 top-1 h-2 w-2 rounded-full bg-[#EA580C]"
                      />
                    )}
                  </span>
                  <span className="truncate">{tab.label}</span>
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
