import React from "react";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { redirect } from "next/navigation";
import { UserQuotaDashboardClient } from "@/components/admin/quota/UserQuotaDashboardClient";
import { Shield } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Enterprise User Quota & Administration Control Center | Utool Workspace",
  description: "Operational console for user profile management, credit allocation, tool permissions, and B2B organizations.",
};

export default async function AdminQuotaPage() {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  return (
    <div className="py-8 px-6 max-w-7xl mx-auto space-y-6 relative overflow-hidden">
      <div className="border-b border-border/80 pb-5 flex items-center gap-2.5">
        <Shield className="h-5 w-5 text-purple-400" />
        <h1 className="text-xl font-extrabold tracking-tight text-foreground">
          User Quota Manager &amp; SaaS Administration
        </h1>
      </div>

      <UserQuotaDashboardClient />
    </div>
  );
}
