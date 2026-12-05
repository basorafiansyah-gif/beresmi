"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ClipboardList,
  Compass,
  Grid2x2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  UserPlus,
  WifiOff,
  Wrench,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useOnlineStatus } from "./PwaProvider";
import { SmoothScrollProvider } from "./SmoothScrollProvider";
import { SPRING_TACTILE, STATE_TRANSITION } from "@/lib/motion";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, loggingOut } = useAuth();
  const isOnline = useOnlineStatus();

  const providerPath = user?.has_provider_profile
    ? "/provider/dashboard"
    : "/onboarding/provider";

  const isHomeActive = pathname === "/";
  const isHistoryActive = pathname === "/history";
  const isProviderActive =
    pathname.startsWith("/provider/dashboard") ||
    pathname.startsWith("/onboarding/provider");
  const isAdminActive = pathname === "/admin";
  const isLoginActive = pathname === "/login";
  const isRegisterActive = pathname === "/register";

  const navLinkClass = (active: boolean) =>
    `relative inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
      active
        ? "text-[#047857]"
        : "text-[#475569] hover:bg-[#F0FDF4] hover:text-[#047857]"
    }`;

  const mobileTabClass = (active: boolean) =>
    `relative flex min-h-[56px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 px-1.5 py-1.5 text-[11px] font-semibold transition-colors ${
      active ? "text-[#047857]" : "text-[#64748B]"
    }`;

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
          <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
              <Link
                href="/"
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#047857] to-[#065F46] text-white shadow-sm shadow-[#047857]/25">
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-heading text-lg font-bold tracking-tight text-[#0F172A]">
                    Beresmi
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    Makassar • Maros • Gowa
                  </span>
                </span>
              </Link>

              {/* Desktop / Tablet Navigation */}
              <nav
                className="hidden items-center gap-1.5 md:flex"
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
                  <Compass className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10">Pesan Jasa</span>
                </Link>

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

                {user?.role === "superadmin" && (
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
                  className="mx-1 h-6 w-px bg-[#E2E8F0]"
                  aria-hidden="true"
                />

                {user ? (
                  <div className="flex items-center gap-2">
                    <div className="rounded-full border border-[#D1FAE5] bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#047857]">
                      {user.full_name}
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={logout}
                      disabled={loggingOut}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Keluar
                    </motion.button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/login"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Masuk
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#047857]/20 transition-colors hover:bg-[#065F46]"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Daftar
                    </Link>
                  </div>
                )}
              </nav>

              {/* Mobile Top User Quick Status */}
              <div className="flex items-center gap-1.5 md:hidden">
                {user ? (
                  <>
                    <span className="max-w-[130px] truncate rounded-full border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#047857]">
                      {user.full_name}
                    </span>
                    <button
                      type="button"
                      onClick={logout}
                      disabled={loggingOut}
                      aria-label="Keluar"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-[#047857] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
                  >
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
                  className="border-t border-[#FDE68A] bg-[#FEF3C7] px-4 py-2 text-xs font-medium text-[#B45309]"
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

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-28 sm:px-6 md:py-7 md:pb-12">
            {children}
          </main>

          {/* Modern Mobile Bottom Navigation with Elevated Center Action Button (< 768px) */}
          <nav
            className="fixed inset-x-0 bottom-0 z-40 flex items-end border-t border-[#E2E8F0] bg-white/95 px-2 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
            aria-label="Navigasi bawah mobile"
          >
            <Link href="/" className={mobileTabClass(isHomeActive)}>
              {isHomeActive && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  transition={SPRING_TACTILE}
                  aria-hidden="true"
                  className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#047857]"
                />
              )}
              <Compass className="h-5 w-5" aria-hidden="true" />
              <span>Beranda</span>
            </Link>

            {!user && (
              <>
                <Link
                  href="/#kategori-jasa"
                  className={mobileTabClass(false)}
                >
                  <Grid2x2 className="h-5 w-5" aria-hidden="true" />
                  <span>Kategori</span>
                </Link>

                <Link
                  href="/#dispatch-form"
                  aria-label="Pesan Jasa Sekarang"
                  className="relative -mt-4 flex min-h-[60px] min-w-[64px] flex-col items-center justify-end gap-1 px-2 pb-1.5 text-[11px] font-bold text-[#047857]"
                >
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_TACTILE}
                    className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#047857] to-[#065F46] text-white shadow-lg shadow-[#047857]/30 ring-4 ring-[#F8FAFC]"
                  >
                    <Plus className="h-6 w-6" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#EA580C]"
                    />
                  </motion.span>
                  <span>Pesan</span>
                </Link>

                <Link
                  href="/login"
                  className={mobileTabClass(isLoginActive)}
                >
                  {isLoginActive && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#047857]"
                    />
                  )}
                  <LogIn className="h-5 w-5" aria-hidden="true" />
                  <span>Masuk</span>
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
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#047857]"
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
                  className="relative -mt-4 flex min-h-[60px] min-w-[76px] flex-col items-center justify-end gap-1 px-2 pb-1.5 text-[11px] font-bold text-[#047857]"
                >
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_TACTILE}
                    className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#047857] to-[#065F46] text-white shadow-lg shadow-[#047857]/30 ring-4 ring-[#F8FAFC]"
                  >
                    <Plus className="h-6 w-6" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#EA580C]"
                    />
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
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#047857]"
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
                  className="relative -mt-4 flex min-h-[60px] min-w-[76px] flex-col items-center justify-end gap-1 px-2 pb-1.5 text-[11px] font-bold text-[#047857]"
                >
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_TACTILE}
                    className={`relative flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-[#F8FAFC] ${
                      isProviderActive
                        ? "bg-[#EA580C] shadow-[#EA580C]/30"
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
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#047857]"
                    />
                  )}
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                  <span>Riwayat</span>
                </Link>
              </>
            )}

            {user?.role === "superadmin" && (
              <>
                <Link
                  href="/admin"
                  aria-label="Panel Admin"
                  className="relative -mt-4 flex min-h-[60px] min-w-[76px] flex-col items-center justify-end gap-1 px-2 pb-1.5 text-[11px] font-bold text-[#047857]"
                >
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_TACTILE}
                    className={`relative flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-[#F8FAFC] ${
                      isAdminActive
                        ? "bg-[#EA580C] shadow-[#EA580C]/30"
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
          </nav>
        </div>
      </SmoothScrollProvider>
    </MotionConfig>
  );
}
