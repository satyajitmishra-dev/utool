import React from "react";
import Link from "next/link";
import { DM_Serif_Display } from "next/font/google";
import { getAuthUser } from "@/lib/auth-server";
import { SupportForm } from "@/components/support/support-form";
import { ArrowLeft, ArrowRight } from "lucide-react";

const dmSerifDisplay = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-dm-serif",
  display: "swap",
});

export const metadata = {
  title: "Get help | UTool Support",
  description: "Describe what's going wrong, attach screenshots, and get help from the UTool team.",
};

export default async function SupportPage() {
  const user = await getAuthUser();

  return (
    <div
      className={`${dmSerifDisplay.variable} min-h-screen bg-[#f3f1fb] dark:bg-background text-[#1d1b3a] dark:text-foreground flex flex-col px-4 sm:px-6 py-6`}
    >
      {/* Minimal top bar */}
      <header className="mx-auto w-full max-w-[620px] flex items-center justify-between gap-4 pb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6b6a85] dark:text-muted-foreground hover:text-[#1d1b3a] dark:hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to UTool
        </Link>

        {user ? (
          <Link
            href="/dashboard/support"
            className="inline-flex items-center gap-1 text-[13px] font-bold text-[#4b35d6] dark:text-[#a58cff] hover:underline"
          >
            Track tickets
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Link
            href="/login?redirect=/support"
            className="text-[13px] font-medium text-[#6b6a85] dark:text-muted-foreground hover:text-[#4b35d6] dark:hover:text-[#a58cff] transition-colors"
          >
            Sign in to track history
          </Link>
        )}
      </header>

      {/* Centered calm Get Help workspace */}
      <main className="flex-1 flex items-center justify-center py-4 sm:py-8">
        <SupportForm
          initialName={user?.name || ""}
          initialEmail={user?.email || ""}
        />
      </main>
    </div>
  );
}
