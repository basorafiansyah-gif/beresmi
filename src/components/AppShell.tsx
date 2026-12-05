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
import { STATE_TRANSITION } from "@/lib/motion";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, loggingOut } = useAuth();
  const isOnline = useOnlineStatus();

  const providerPath = user?.has_provider_profile
    ? "/provider/dashboard"
    : "/onboarding/provider";

  const navLinkClass = (active: boolean) =>
    `relative inline-flex min-h-[44px] items-center gap-2 rounded-[10px] px-3.5 py-2 text-sm font-semibold transition-colors ${
      active
        ? "bg-[#F0FDFA] text-[#0F766E] shadow-[inset_0_-2px_0_0_#0F766E]"
        : "text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
    }`;

  const mobileTabClass = (active: boolean) =>
    `relative flex min-h-[56px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 px-2 py-1.5 text-xs font-semibold transition-colors ${
      active ? "text-[#0F766E]" : "text-[#64748B]"
    }`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link
            href="/"
            className="flex min-h-[44px] items-center gap-2.5 rounded-[10px] pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#0F766E] text-white">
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
            <Link href="/" className={navLinkClass(pathname === "/")}>
              <Compass className="h-4 w-4" aria-hidden="true" />
              Pesan Jasa
            </Link>

            {user?.role === "customer" && (
              <Link
                href="/history"
                className={navLinkClass(pathname === "/history")}
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Riwayat
              </Link>
            )}

            {user?.role === "provider" && (
              <>
                <Link
                  href={providerPath}
                  className={navLinkClass(
                    pathname.startsWith("/provider/dashboard") ||
                      pathname.startsWith("/onboarding/provider")
                  )}
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  {user.has_provider_profile
                    ? "Dashboard Mitra"
                    : "Lengkapi Profil"}
                </Link>
                <Link
                  href="/history"
                  className={navLinkClass(pathname === "/history")}
                >
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  Riwayat Order
                </Link>
              </>
            )}

            {user?.role === "superadmin" && (
              <Link
                href="/admin"
                className={navLinkClass(pathname === "/admin")}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Panel Admin
              </Link>
            )}

            <div className="mx-1 h-6 w-px bg-[#E2E8F0]" aria-hidden="true" />

            {user ? (
              <div className="flex items-center gap-2">
                <div className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569]">
                  {user.full_name}
                </div>
                <button
                  type="button"
                  onClick={logout}
                  disabled={loggingOut}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C] disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Keluar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#115E59]"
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
              <span className="max-w-[140px] truncate rounded-full border border-[#E2E8F0] bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E]">
                {user.full_name}
              </span>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white"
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 md:py-7 md:pb-12">
        {children}
      </main>

      {/* Mobile Bottom Navigation (< 768px) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#E2E8F0] bg-white md:hidden"
        aria-label="Navigasi bawah mobile"
      >
        <Link href="/" className={mobileTabClass(pathname === "/")}>
          {pathname === "/" && (
            <motion.span
              layoutId="mobile-tab-indicator"
              transition={{ type: "spring", stiffness: 460, damping: 32 }}
              aria-hidden="true"
              className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-[#0F766E]"
            />
          )}
          <Compass className="h-5 w-5" aria-hidden="true" />
          <span>Beranda</span>
        </Link>

        {!user && (
          <>
            <Link
              href="/login"
              className={mobileTabClass(pathname === "/login")}
            >
              <LogIn className="h-5 w-5" aria-hidden="true" />
              <span>Masuk</span>
            </Link>
            <Link
              href="/register"
              className={mobileTabClass(pathname === "/register")}
            >
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              <span>Daftar</span>
            </Link>
          </>
        )}

        {user?.role === "customer" && (
          <>
            <Link
              href="/history"
              className={mobileTabClass(pathname === "/history")}
            >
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
              className={mobileTabClass(
                pathname.startsWith("/provider/dashboard") ||
                  pathname.startsWith("/onboarding/provider")
              )}
            >
              <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/history"
              className={mobileTabClass(pathname === "/history")}
            >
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
              className={mobileTabClass(pathname === "/admin")}
            >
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
    </MotionConfig>
  );
}
