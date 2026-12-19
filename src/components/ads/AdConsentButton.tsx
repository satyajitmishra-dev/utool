"use client";

import React, { useContext } from "react";
import { AdContext } from "@/context/AdContext";
import { Button } from "@/components/ui/button";
import { Cookie } from "lucide-react";

export function AdConsentButton() {
  const ctx = useContext(AdContext);
  if (!ctx) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => ctx.openConsentManager()}
        className="rounded-xl text-xs"
      >
        <Cookie className="h-3.5 w-3.5 mr-1.5" />
        Manage Cookie &amp; Ad Preferences
      </Button>
      {ctx.consent.saved && (ctx.consent.advertising || ctx.consent.analytics) && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => ctx.withdrawConsent()}
          className="rounded-xl text-xs text-muted-foreground hover:text-foreground"
        >
          Withdraw Non-Essential Consent
        </Button>
      )}
    </div>
  );
}
