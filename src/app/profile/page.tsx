import React from "react";
import { getSessionUser } from "@/lib/auth";
import {
  getProviderByUserId,
  listAllProvidersForAdmin,
  listReportsForAdmin,
} from "@/lib/queries";
import { isAdminRole } from "@/lib/types";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();

  let adminSummary: {
    pendingProviders: number;
    activeProviders: number;
    unresolvedReports: number;
  } | null = null;

  let providerSummary: {
    business_name: string;
    category: string;
    city: string;
    district: string;
    status: "pending" | "active" | "rejected" | "suspended";
    is_available: boolean;
  } | null = null;

  if (user && isAdminRole(user.role)) {
    const [providers, reports] = await Promise.all([
      listAllProvidersForAdmin(),
      listReportsForAdmin(),
    ]);
    adminSummary = {
      pendingProviders: providers.filter((p) => p.status === "pending").length,
      activeProviders: providers.filter((p) => p.status === "active").length,
      unresolvedReports: reports.filter((r) => !r.is_resolved).length,
    };
  } else if (user?.role === "provider") {
    const profile = await getProviderByUserId(user.id);
    if (profile) {
      providerSummary = {
        business_name: profile.business_name,
        category: profile.category,
        city: profile.city,
        district: profile.district,
        status: profile.status,
        is_available: profile.is_available,
      };
    }
  }

  return (
    <ProfileClient
      initialUser={user}
      adminSummary={adminSummary}
      providerSummary={providerSummary}
    />
  );
}
