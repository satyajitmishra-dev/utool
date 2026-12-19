import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { Sparkles, Calendar, Zap, ShieldCheck } from "lucide-react";

export const metadata = constructMetadata({
  title: "UTool Changelog — Product Updates & Compliance Releases | UTool",
  description: "Track UTool product updates, UI improvements, privacy transparency updates, and newly launched browser utilities.",
  canonicalPath: "/changelog",
});

export default function ChangelogPage() {
  const releases = [
    {
      version: "v2.0.0",
      date: "December 19, 2026",
      badge: "UX & Compliance",
      title: "One-Click Workspace Redesign & AdSense Readiness",
      changes: [
        "Redesigned homepage around instant intent search, rotating tool spotlight, recent tools, starred favourites, voice search, and English/Hindi/Bengali UI switching.",
        "Updated Privacy Policy, Cookies Policy, Terms, About, Security, and Disclaimer pages with accurate local-vs-server processing disclosures.",
        "Removed duplicate doorway pages and Coming Soon tools from search sitemaps and ad eligibility rules.",
        "Added a real contact form on /contact and an automated quality audit dashboard in /admin/quality-audit.",
      ],
      icon: Sparkles,
    },
    {
      version: "v1.1.0",
      date: "June 18, 2026",
      badge: "Feature Release",
      title: "Wi-Fi Auto-Login QR Codes & PDF Workflows",
      changes: [
        "Released Wi-Fi QR code generation for compatible smartphone cameras.",
        "Improved local PDF merging by copying page object streams directly to preserve vector fonts and text quality.",
        "Expanded developer, text, color, and security tool libraries.",
      ],
      icon: Zap,
    },
    {
      version: "v1.0.0",
      date: "June 10, 2026",
      badge: "Initial Launch",
      title: "UTool Online Workspace Launch",
      changes: [
        "Launched UTool with core browser-based PDF, image, text, and developer utilities.",
        "Added optional Firebase Authentication, daily quota management, and Razorpay Pro subscriptions.",
        "Added Upstash Redis edge redirection for shortened URLs.",
      ],
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            Release Log
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground leading-tight">
            Product Changelog
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            A summary of major releases, usability improvements, and platform updates on UTool.
          </p>
        </div>

        <div className="relative border-l border-border pl-6 ml-4 space-y-10">
          {releases.map((release) => {
            const Icon = release.icon;
            return (
              <div key={release.version} className="relative">
                <div className="absolute -left-[38px] top-1.5 h-6 w-6 rounded-full bg-background border border-primary flex items-center justify-center text-primary z-10">
                  <Icon className="h-3 w-3" />
                </div>
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-mono font-bold text-primary">{release.version}</span>
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {release.date}
                    </span>
                    <Badge variant="primary" className="text-[10px] font-bold tracking-wider">{release.badge}</Badge>
                  </div>
                  <h2 className="text-base font-bold text-foreground">{release.title}</h2>
                  <GlassCard className="p-6" hover={false}>
                    <ul className="space-y-2.5 text-xs text-muted-foreground">
                      {release.changes.map((change, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="text-primary mt-0.5">•</span>
                          <span className="leading-relaxed">{change}</span>
                        </li>
                      ))}
                    </ul>
                  </GlassCard>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
