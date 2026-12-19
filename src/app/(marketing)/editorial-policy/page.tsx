import React from "react";
import Link from "next/link";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { CheckSquare, ShieldCheck, Scroll } from "lucide-react";

export const metadata = constructMetadata({
  title: "Editorial Policy & Content Standards | UTool",
  description: "How UTool writes, tests, updates, and attributes guides and tool documentation for accuracy and user trust.",
  canonicalPath: "/editorial-policy",
});

export default function EditorialPolicyPage() {
  const policies = [
    {
      icon: CheckSquare,
      title: "Tested Against Real Tool Behavior",
      desc: "Documentation and tutorials are written around UTool's actual implemented features, supported file formats, and browser or API limits.",
    },
    {
      icon: ShieldCheck,
      title: "Honest Privacy Disclosures",
      desc: "We clearly separate local browser-based utilities from server-assisted AI, OCR, and lookup features so users know how their inputs are handled.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Scroll className="h-3.5 w-3.5" />
            Editorial Policy
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground leading-tight">
            Our Content &amp; Quality Standards
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            UTool publishes practical guides and tool documentation intended to help visitors solve real document, image, media, and developer tasks accurately.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {policies.map((policy) => {
            const Icon = policy.icon;
            return (
              <GlassCard key={policy.title} className="p-6 flex flex-col sm:flex-row gap-5 items-start" hover={false}>
                <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-foreground">{policy.title}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">{policy.desc}</p>
                </div>
              </GlassCard>
            );
          })}
        </div>

        <div className="space-y-5 text-sm text-muted-foreground leading-relaxed">
          <h2 className="text-base font-bold text-foreground">Authorship &amp; Attribution</h2>
          <p>
            Articles and tool documentation are authored and maintained by{" "}
            <Link href="/authors/satyajit-mishra" className="text-primary underline">Satyajit Mishra</Link>{" "}
            and the{" "}
            <Link href="/authors/utool-editorial" className="text-primary underline">UTool Editorial Team</Link>.
            We do not publish fabricated author personas, fake reviews, or unverified testimonials.
          </p>
          <h2 className="text-base font-bold text-foreground">Updates &amp; Corrections</h2>
          <p>
            We update guides whenever tool behavior, browser compatibility, or privacy practices change. If you spot an error, outdated instruction, or broken link, please report it via our{" "}
            <Link href="/contact" className="text-primary underline">Contact page</Link> or email{" "}
            <span className="text-primary font-semibold">healgodse@gmail.com</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
