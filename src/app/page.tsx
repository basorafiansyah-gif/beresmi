import React from "react";
import { getSessionUser } from "@/lib/auth";
import { reconcileAllSearchingRequests } from "@/lib/dispatch";
import { getActiveCustomerRequestId } from "@/lib/queries";
import { CustomerHomeClient } from "@/components/CustomerHomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  let activeRequest = null;

  if (user?.role === "customer") {
    await reconcileAllSearchingRequests();
    activeRequest = await getActiveCustomerRequestId(user.id);
  }

  return <CustomerHomeClient activeRequest={activeRequest} />;
}
