import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import { AdsManagerClient } from "@/components/admin/AdsManagerClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ad Monetization Control | Utool Workspace",
  description: "Configure system-wide placements, active ad providers, privacy rules, and analytics reports.",
};

export default async function AdminAdsPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  return <AdsManagerClient />;
}
