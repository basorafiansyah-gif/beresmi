import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { reconcileRequest } from "@/lib/dispatch";
import { getServiceRequestDetail, toPublicServiceRequest } from "@/lib/queries";
import { LiveMatchingClient } from "@/components/LiveMatchingClient";

export const dynamic = "force-dynamic";

export default async function MatchingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, getSessionUser()]);

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/request/${id}/matching`)}`);
  }

  let detail = await getServiceRequestDetail(id);

  if (!detail) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Permintaan Tidak Ditemukan
        </h1>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  if (detail.customer_id !== user.id && user.role !== "superadmin") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#FECACA] bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Akses Ditolak
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Anda tidak memiliki akses untuk memantau permintaan ini.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  if (detail.status === "searching") {
    await reconcileRequest(id);
    detail = (await getServiceRequestDetail(id)) ?? detail;
  }

  if (detail.status === "accepted" || detail.status === "completed") {
    redirect(`/chat/${detail.id}`);
  }

  return (
    <LiveMatchingClient
      initialRequest={toPublicServiceRequest(detail, {
        hideDispatchInternals: user.role === "customer",
      })}
      initialServerNow={new Date().toISOString()}
    />
  );
}
