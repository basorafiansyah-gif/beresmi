"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Briefcase,
  ClipboardList,
  Compass,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, loggingOut } = useAuth();
  const isOnline = useOnlineStatus();

  const isAdmin = isAdminRole(user?.role);

  const providerPath = user?.has_provider_profile
    ? "/provider/dashboard"
    : "/onboarding/provider";

  const isHomeActive = pathname === "/";
  const isHistoryActive = pathname === "/history";
  const isProviderActive =
    pathname.startsWith("/provider/dashboard") ||
    pathname.startsWith("/onboarding/provider");
  const isAdminActive = pathname === "/admin";
  const isRegisterActive = pathname === "/register";

  const navLinkClass = (active: boolean) =>
    `relative inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
      active
        ? "text-[#047857]"
        : "text-[#475569] hover:bg-[#F0FDF4] hover:text-[#047857]"
    }`;

  const mobileTabClass = (active: boolean) =>
    `relative flex min-h-[54px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-xs font-semibold transition-colors ${
      active ? "text-[#047857]" : "text-[#64748B] active:text-[#0F172A]"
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

          <header className="sticky top-0 z-40 border-b border-[#E2E8F0]/90 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6 sm:py-2.5">
              <Link
                href="/"
                className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-xl pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] sm:gap-2.5 sm:pr-2"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#047857] text-white shadow-sm shadow-[#047857]/25 sm:h-10 sm:w-10">
                  <Wrench className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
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

              {/* Desktop / Tablet Navigation */}
              <nav
                className="hidden items-center gap-1 md:flex"
                aria-label="Navigasi utama"
              >
                <Link href="/" className={navLinkClass(isHomeActive)}>
                  {isHomeActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]"
                    />
                  )}
                  <Compass
                    className="relative z-10 h-4 w-4"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">Pesan Jasa</span>
                </Link>

                {!user && (
                  <Link
                    href="/register?role=provider"
                    className={navLinkClass(false)}
                  >
                    <Briefcase
                      className="relative z-10 h-4 w-4"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">Daftar Mitra</span>
                  </Link>
                )}

                {user?.role === "customer" && (
                  <Link
                    href="/history"
                    className={navLinkClass(isHistoryActive)}
                  >
                    {isHistoryActive && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]"
                      />
                    )}
                    <ClipboardList
                      className="relative z-10 h-4 w-4"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">Riwayat</span>
                  </Link>
                )}

                {user?.role === "provider" && (
                  <>
                    <Link
                      href={providerPath}
                      className={navLinkClass(isProviderActive)}
                    >
                      {isProviderActive && (
                        <motion.span
                          layoutId="desktop-nav-pill"
                          transition={SPRING_TACTILE}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]"
                        />
                      )}
                      <LayoutDashboard
                        className="relative z-10 h-4 w-4"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">
                        {user.has_provider_profile
                          ? "Dashboard Mitra"
                          : "Lengkapi Profil"}
                      </span>
                      {user.provider_status === "pending" && (
                        <span
                          title="Menunggu verifikasi Admin"
                          className="relative z-10 h-2 w-2 rounded-full bg-[#EA580C]"
                        />
                      )}
                    </Link>
                    <Link
                      href="/history"
                      className={navLinkClass(isHistoryActive)}
                    >
                      {isHistoryActive && (
                        <motion.span
                          layoutId="desktop-nav-pill"
                          transition={SPRING_TACTILE}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]"
                        />
                      )}
                      <ClipboardList
                        className="relative z-10 h-4 w-4"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">Riwayat Order</span>
                    </Link>
                  </>
                )}

                {isAdmin && (
                  <Link href="/admin" className={navLinkClass(isAdminActive)}>
                    {isAdminActive && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5]"
                      />
                    )}
                    <ShieldCheck
                      className="relative z-10 h-4 w-4"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">Panel Admin</span>
                  </Link>
                )}

                <div
                  className="mx-1.5 h-6 w-px bg-[#E2E8F0]"
                  aria-hidden="true"
                />

                {user ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 rounded-full border border-[#D1FAE5] bg-[#F0FDF4] py-1 pl-3 pr-2 text-xs font-semibold text-[#047857]">
                      <span className="max-w-[140px] truncate">
                        {user.full_name}
                      </span>
                      <span className="rounded-full bg-[#047857] px-2 py-0.5 text-xs font-bold text-white">
                        {getRoleDisplayLabel(user.role)}
                      </span>
                    </div>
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

              {/* Mobile Top User Quick Status (Single Masuk CTA here) */}
              <div className="flex items-center gap-1.5 md:hidden">
                {user ? (
                  <>
                    <span className="inline-flex max-w-[148px] items-center gap-1.5 rounded-full border border-[#D1FAE5] bg-[#ECFDF5] py-1 pl-2.5 pr-2 text-xs font-semibold text-[#047857]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{user.full_name}</span>
                    </span>
                    <button
                      type="button"
                      onClick={logout}
                      disabled={loggingOut}
                      aria-label="Keluar"
                      className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] transition-colors active:bg-[#FEE2E2] active:text-[#B91C1C] disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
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
            className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-3.5 py-4 pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:px-6 md:py-7 md:pb-12"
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
                  Pesan Jasa
                </Link>
                {!user && (
                  <Link
                    href="/register?role=provider"
                    className="font-semibold text-[#047857] transition-colors hover:underline"
                  >
                    Daftar Penyedia Jasa
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="font-semibold text-[#047857] transition-colors hover:underline"
                  >
                    Panel Admin
                  </Link>
                )}
              </div>
            </div>
          </footer>

          {/* Mobile App Bottom Navigation Dock (< 768px) */}
          <nav
            className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0]/90 bg-white/95 px-3 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-0.5 shadow-[0_-4px_16px_rgba(15,23,42,0.05)] backdrop-blur-md md:hidden"
            aria-label="Navigasi bawah mobile"
          >
            <div className="mx-auto flex max-w-md items-end justify-around">
              <Link href="/" className={mobileTabClass(isHomeActive)}>
                {isHomeActive && (
                  <motion.span
                    layoutId="mobile-tab-indicator"
                    transition={SPRING_TACTILE}
                    aria-hidden="true"
                    className="absolute inset-x-5 -top-0.5 h-[3px] rounded-b-full bg-[#047857]"
                  />
                )}
                <Compass className="h-5 w-5" aria-hidden="true" />
                <span>Beranda</span>
              </Link>

              {!user && (
                <>
                  <Link
                    href="/#dispatch-form"
                    aria-label="Pesan Jasa Sekarang"
                    className="relative -mt-4 flex min-h-[60px] min-w-[72px] flex-1 flex-col items-center justify-end gap-0.5 px-2 pb-1 text-xs font-bold text-[#047857]"
                  >
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_TACTILE}
                      className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#047857] to-[#065F46] text-white shadow-lg shadow-[#047857]/30 ring-4 ring-white"
                    >
                      <Plus className="h-6 w-6" aria-hidden="true" />
                    </motion.span>
                    <span>Pesan</span>
                  </Link>

                  <Link
                    href="/register"
                    className={mobileTabClass(isRegisterActive)}
                  >
                    {isRegisterActive && (
                      <motion.span
                        layoutId="mobile-tab-indicator"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="absolute inset-x-5 -top-0.5 h-[3px] rounded-b-full bg-[#047857]"
                      />
                    )}
                    <UserPlus className="h-5 w-5" aria-hidden="true" />
                    <span>Daftar</span>
                  </Link>
                </>
              )}

              {user?.role === "customer" && (
                <>
                  <Link
                    href="/#dispatch-form"
                    aria-label="Buat Permintaan Jasa"
                    className="relative -mt-4 flex min-h-[60px] min-w-[76px] flex-1 flex-col items-center justify-end gap-0.5 px-2 pb-1 text-xs font-bold text-[#047857]"
                  >
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_TACTILE}
                      className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#047857] to-[#065F46] text-white shadow-lg shadow-[#047857]/30 ring-4 ring-white"
                    >
                      <Plus className="h-6 w-6" aria-hidden="true" />
                    </motion.span>
                    <span>Pesan Jasa</span>
                  </Link>

                  <Link
                    href="/history"
                    className={mobileTabClass(isHistoryActive)}
                  >
                    {isHistoryActive && (
                      <motion.span
                        layoutId="mobile-tab-indicator"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="absolute inset-x-5 -top-0.5 h-[3px] rounded-b-full bg-[#047857]"
                      />
                    )}
                    <ClipboardList className="h-5 w-5" aria-hidden="true" />
                    <span>Riwayat</span>
                  </Link>
                </>
              )}

              {user?.role === "provider" && (
                <>
                  <Link
                    href={providerPath}
                    aria-label={
                      user.has_provider_profile
                        ? "Dashboard Mitra"
                        : "Lengkapi Profil Mitra"
                    }
                    className="relative -mt-4 flex min-h-[60px] min-w-[76px] flex-1 flex-col items-center justify-end gap-0.5 px-2 pb-1 text-xs font-bold text-[#047857]"
                  >
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_TACTILE}
                      className={`relative flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white ${
                        isProviderActive
                          ? "bg-[#065F46] shadow-[#065F46]/30"
                          : "bg-gradient-to-br from-[#047857] to-[#065F46] shadow-[#047857]/30"
                      }`}
                    >
                      <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                    </motion.span>
                    <span>Dashboard</span>
                  </Link>

                  <Link
                    href="/history"
                    className={mobileTabClass(isHistoryActive)}
                  >
                    {isHistoryActive && (
                      <motion.span
                        layoutId="mobile-tab-indicator"
                        transition={SPRING_TACTILE}
                        aria-hidden="true"
                        className="absolute inset-x-5 -top-0.5 h-[3px] rounded-b-full bg-[#047857]"
                      />
                    )}
                    <ClipboardList className="h-5 w-5" aria-hidden="true" />
                    <span>Riwayat</span>
                  </Link>
                </>
              )}

              {isAdmin && (
                <>
                  <Link
                    href="/admin"
                    aria-label="Panel Admin"
                    className="relative -mt-4 flex min-h-[60px] min-w-[76px] flex-1 flex-col items-center justify-end gap-0.5 px-2 pb-1 text-xs font-bold text-[#047857]"
                  >
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_TACTILE}
                      className={`relative flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white ${
                        isAdminActive
                          ? "bg-[#065F46] shadow-[#065F46]/30"
                          : "bg-gradient-to-br from-[#047857] to-[#065F46] shadow-[#047857]/30"
                      }`}
                    >
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </motion.span>
                    <span>Admin</span>
                  </Link>

                  <button
                    type="button"
                    onClick={logout}
                    disabled={loggingOut}
                    className={mobileTabClass(false)}
                  >
                    <LogOut className="h-5 w-5" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </>
              )}
            </div>
          </nav>
        </div>
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
