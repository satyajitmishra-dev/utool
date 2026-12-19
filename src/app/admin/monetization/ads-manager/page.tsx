import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import { AdsManagerClient } from "@/components/admin/AdsManagerClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ads Manager — Monetization Control Center | UTool Admin",
  description: "Manage Google AdSense, Adsterra, custom ad networks, placements, encrypted credentials, and analytics.",
};

export default async function AdminAdsManagerPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  return <AdsManagerClient />;
}
