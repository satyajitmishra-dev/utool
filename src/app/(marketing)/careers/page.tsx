import React from "react";
import Link from "next/link";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { Briefcase } from "lucide-react";

export const metadata = constructMetadata({
  title: "Careers at UTool",
  description: "Information about collaborating or contributing to UTool.",
  canonicalPath: "/careers",
  noIndex: true,
});

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <div className="space-y-4">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Briefcase className="h-3.5 w-3.5" />
            Careers
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground leading-tight">
            No open positions right now
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            UTool is currently developed and maintained independently by its founder. We do not have active full-time job openings at this time.
          </p>
        </div>

        <GlassCard className="p-6 space-y-3" hover={false}>
          <h2 className="text-sm font-bold text-foreground">Feedback, Bug Reports &amp; Collaboration</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            If you are a developer, designer, or writer interested in reporting an issue or suggesting a feature, please reach out through our{" "}
            <Link href="/contact" className="text-primary underline font-semibold">Contact page</Link>.
          </p>
        </GlassCard>
      </div>
    </div>
  );
}
