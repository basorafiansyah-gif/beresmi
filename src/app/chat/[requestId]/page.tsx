import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  getServiceRequestDetail,
  listMessagesForRequest,
  toPublicServiceRequest,
} from "@/lib/queries";
import { ChatRoomClient } from "@/components/ChatRoomClient";
import { isAdminRole } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ChatRoomPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const [{ requestId }, user] = await Promise.all([params, getSessionUser()]);

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/chat/${requestId}`)}`);
  }

  const detail = await getServiceRequestDetail(requestId);
  if (!detail) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Pesanan Tidak Ditemukan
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

  const isCustomer = detail.customer_id === user.id;
  const isMatchedProvider = Boolean(
    detail.matched_provider_user_id &&
      detail.matched_provider_user_id === user.id
  );
  const isAdmin = isAdminRole(user.role);

  if (!isCustomer && !isMatchedProvider && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#FECACA] bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Akses Ditolak
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Ruang chat ini hanya dapat diakses oleh customer dan penyedia jasa terkait.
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
    redirect(`/request/${detail.id}/matching`);
  }

  if (detail.status !== "accepted" && detail.status !== "completed") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
        <h1 className="font-heading text-xl font-bold text-[#0F172A]">
          Ruang Chat Tidak Tersedia
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Pesanan ini berstatus &ldquo;{detail.status}&rdquo; sehingga sesi chat tidak aktif.
        </p>
        <Link
          href="/history"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#047857] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46]"
        >
          Lihat Riwayat
        </Link>
      </div>
    );
  }

  const messages = await listMessagesForRequest(requestId);

  return (
    <ChatRoomClient
      initialRequest={toPublicServiceRequest(detail, {
        hideDispatchInternals: isCustomer,
      })}
      initialMessages={messages}
      isCustomer={isCustomer}
      isReadOnlyAdmin={isAdmin && !isCustomer && !isMatchedProvider}
    />
  );
}
