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
        ? "text-[#C2410C]"
        : "text-[#57534E] hover:bg-[#FFF7ED] hover:text-[#1C1917]"
    }`;

  const mobileTabClass = (active: boolean) =>
    `relative flex min-h-[58px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 px-2 py-1.5 text-xs font-semibold transition-colors ${
      active ? "text-[#EA580C]" : "text-[#78716C]"
    }`;

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollProvider>
        <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1C1917]">
          <header className="sticky top-0 z-40 border-b border-[#E7E5E4] bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
              <Link
                href="/"
                className="flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EA580C] text-white shadow-sm shadow-[#EA580C]/20">
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="font-heading text-lg font-bold tracking-tight text-[#1C1917]">
                    Beresmi
                  </span>
                  <span className="text-[11px] font-medium text-[#78716C]">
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
                      className="absolute inset-0 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]"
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
                        className="absolute inset-0 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]"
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
                          className="absolute inset-0 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]"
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
                          className="absolute inset-0 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]"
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
                        className="absolute inset-0 rounded-xl border border-[#FED7AA] bg-[#FFF7ED]"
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
                  className="mx-1 h-6 w-px bg-[#E7E5E4]"
                  aria-hidden="true"
                />

                {user ? (
                  <div className="flex items-center gap-2">
                    <div className="rounded-full border border-[#E7E5E4] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#57534E]">
                      {user.full_name}
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={logout}
                      disabled={loggingOut}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E7E5E4] bg-white px-3.5 py-2 text-sm font-semibold text-[#57534E] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Keluar
                    </motion.button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Link
                      href="/login"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E7E5E4] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FAF8F5]"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Masuk
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#C2410C]"
                    >
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                      Daftar
                    </Link>
                  </div>
                )}
              </nav>

              {/* Mobile Top User Quick Status */}
              <div className="flex items-center gap-2 md:hidden">
                {user ? (
                  <span className="max-w-[150px] truncate rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-3 py-1 text-xs font-semibold text-[#C2410C]">
                    {user.full_name}
                  </span>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C2410C]"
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
                  className="border-t border-[#FDE68A] bg-[#FEF3C7] px-4 py-2 text-xs font-medium text-[#D97706]"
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

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 md:py-7 md:pb-12">
            {children}
          </main>

          {/* Mobile Bottom Navigation (< 768px) */}
          <nav
            className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#E7E5E4] bg-white/95 backdrop-blur-md md:hidden"
            aria-label="Navigasi bawah mobile"
          >
            <Link href="/" className={mobileTabClass(isHomeActive)}>
              {isHomeActive && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  transition={SPRING_TACTILE}
                  aria-hidden="true"
                  className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
                />
              )}
              <Compass className="h-5 w-5" aria-hidden="true" />
              <span>Beranda</span>
            </Link>

            {!user && (
              <>
                <Link
                  href="/login"
                  className={mobileTabClass(isLoginActive)}
                >
                  {isLoginActive && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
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
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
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
                  href="/history"
                  className={mobileTabClass(isHistoryActive)}
                >
                  {isHistoryActive && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
                    />
                  )}
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                  <span>Riwayat</span>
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

            {user?.role === "provider" && (
              <>
                <Link
                  href={providerPath}
                  className={mobileTabClass(isProviderActive)}
                >
                  {isProviderActive && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
                    />
                  )}
                  <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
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
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
                    />
                  )}
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                  <span>Riwayat</span>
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

            {user?.role === "superadmin" && (
              <>
                <Link
                  href="/admin"
                  className={mobileTabClass(isAdminActive)}
                >
                  {isAdminActive && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={SPRING_TACTILE}
                      aria-hidden="true"
                      className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#F97316]"
                    />
                  )}
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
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
