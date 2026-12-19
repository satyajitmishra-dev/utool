import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { Cookie, BarChart3, CheckCircle2, Lock, Megaphone } from "lucide-react";
import Link from "next/link";
import { AdConsentButton } from "@/components/ads/AdConsentButton";

export const metadata = constructMetadata({
  title: "Cookies Policy — Essential, Analytics & AdSense Cookies | utool",
  description: "Read the UTool Cookies Policy explaining essential authentication cookies, user preference storage, analytics, and Google AdSense advertising cookies.",
  canonicalPath: "/cookies",
});

export default function CookiesPage() {
  const cookieTypes = [
    {
      icon: Lock,
      title: "Strictly Necessary / Authentication",
      desc: "Used for Firebase Authentication sessions, security tokens, and remembering your cookie consent choice."
    },
    {
      icon: CheckCircle2,
      title: "User Settings & Preferences",
      desc: "LocalStorage and session storage keep your light/dark theme, sidebar layout, and temporary tool drafts in your browser."
    },
    {
      icon: BarChart3,
      title: "Performance & Usage Analytics",
      desc: "We use Google Analytics, Microsoft Clarity, and Vercel Analytics to measure page performance, feature usage, and error rates so we can improve reliability."
    },
    {
      icon: Megaphone,
      title: "Advertising Cookies (Google AdSense & Optional Partners)",
      desc: "Google and, only if explicitly enabled by administrators, additional ad networks (such as Adsterra) may use cookies on eligible content pages after required consent. You can manage or withdraw consent below or via Google Ads Settings."
    }
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-12">
        {/* Header */}
        <div className="space-y-4 max-w-xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Cookie className="h-3.5 w-3.5" />
            Cookie Settings
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground leading-tight">
            Cookies Policy
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            Last Updated: December 19, 2026. Effective Immediately.
          </p>
          <AdConsentButton />
        </div>

        {/* Categories */}
        <div className="space-y-6">
          <h2 className="text-h3 font-bold text-foreground">How We Use Cookies</h2>
          <div className="grid grid-cols-1 gap-6">
            {cookieTypes.map((type) => {
              const Icon = type.icon;
              return (
                <GlassCard key={type.title} className="p-6 flex gap-4 items-start">
                  <div className="h-9 w-9 rounded-xl bg-primary/5 text-primary flex items-center justify-center shrink-0">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-foreground">{type.title}</h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {type.desc}
                    </p>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>

        {/* More details */}
        <div className="space-y-6 text-xs text-muted-foreground leading-relaxed">
          <h2 className="text-sm font-bold text-foreground">Managing Cookie &amp; Ad Preferences</h2>
          <p>
            You can manage or clear cookies in your browser settings at any time (Chrome, Firefox, Safari, Edge). Note that disabling strictly necessary cookies may prevent sign-in and billing features from working properly.
          </p>
          <p>
            To opt out of personalized advertising from Google, visit{" "}
            <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              Google Ads Settings
            </a>{" "}
            or{" "}
            <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              aboutads.info
            </a>.
          </p>
          <p>
            For questions, contact us at <span className="text-primary font-semibold">healgodse@gmail.com</span> or via our{" "}
            <Link href="/contact" className="text-primary hover:underline">Contact page</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
