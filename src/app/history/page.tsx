import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { reconcileAllSearchingRequests } from "@/lib/dispatch";
import {
  getProviderByUserId,
  listRequestsForCustomer,
  listRequestsForProvider,
} from "@/lib/queries";
import { HistoryClient } from "@/components/HistoryClient";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/history");
  }

  reconcileAllSearchingRequests();

  const requests =
    user.role === "provider"
      ? (() => {
          const provider = getProviderByUserId(user.id);
          return provider ? listRequestsForProvider(provider.id) : [];
        })()
      : listRequestsForCustomer(user.id);

  return <HistoryClient requests={requests} role={user.role} />;
}
