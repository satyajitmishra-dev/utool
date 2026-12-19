"use client";

import React from "react";
import { OneClickLangProvider } from "@/context/OneClickLangContext";
import { OneClickHeader } from "@/components/layout/OneClickHeader";
import { SiteFooter } from "@/components/layout/site-footer";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <OneClickLangProvider>
      <div className="flex min-h-screen flex-col relative bg-background text-foreground">
        <OneClickHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </OneClickLangProvider>
  );
}
