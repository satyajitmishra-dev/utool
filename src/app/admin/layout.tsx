import React from "react";
import { Manrope, JetBrains_Mono } from "next/font/google";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth-server";
import { isAdmin } from "@/app/actions/support";
import { AdminShell } from "@/components/admin/AdminShell";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-admin-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-admin-mono",
  display: "swap",
});

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser();
  if (!user || !(await isAdmin(user.uid))) {
    redirect("/");
  }

  const operatorName = String(user.name || user.email || "Admin");
  const operatorEmail = String(user.email || "");

  return (
    <div className={`${manrope.variable} ${jetbrainsMono.variable} admin-shell-root`}>
      <AdminShell operatorName={operatorName} operatorEmail={operatorEmail}>
        {children}
      </AdminShell>
    </div>
  );
}
