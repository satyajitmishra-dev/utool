import React from "react";
import Link from "next/link";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { Activity } from "lucide-react";

export const metadata = constructMetadata({
  title: "Service Architecture & Availability | UTool",
  description: "Overview of UTool's browser-based and server-assisted service components.",
  canonicalPath: "/status",
  noIndex: true,
});

export default function StatusPage() {
  const components = [
    {
      name: "Browser-Based Tool Runtimes",
      desc: "PDF merge/split/convert, image compression, text tools, JSON/code formatters, color tools, and password generator run in your browser once loaded.",
    },
    {
      name: "Authentication & Account Storage",
      desc: "Sign-in, saved preferences, quotas, and support tickets are powered by Firebase Authentication and Cloud Firestore.",
    },
    {
      name: "Short Link Redirection",
      desc: "Shortened URLs are served via Upstash Redis and serverless routes.",
    },
    {
      name: "AI, OCR & Transcription APIs",
      desc: "Optional server-assisted tools rely on third-party AI/OCR providers and depend on external provider availability.",
    },
    {
      name: "Billing & Payments",
      desc: "Optional Pro subscriptions are processed through Razorpay.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <div className="space-y-4">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Activity className="h-3.5 w-3.5" />
            Service Overview
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground leading-tight">
            Platform Components
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            UTool does not publish simulated uptime percentages. Below is an overview of the components that power the workspace. If you experience an outage or tool error, please{" "}
            <Link href="/contact" className="text-primary underline font-semibold">report it here</Link>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {components.map((comp) => (
            <GlassCard key={comp.name} className="p-5 space-y-1.5" hover={false}>
              <h2 className="text-sm font-bold text-foreground">{comp.name}</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{comp.desc}</p>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
}
