import React from "react";
import { getSessionUser } from "@/lib/auth";
import { ProfileClient } from "@/components/ProfileClient";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();
  return <ProfileClient initialUser={user} />;
}
