import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { ShieldCheck, Sparkles, Cpu, Mail, MapPin, Award, User } from "lucide-react";
import { authors } from "@/config/authors";
import Link from "next/link";

export const metadata = constructMetadata({
  title: "About UTool — All-in-One Online Workspace | utool",
  description: "Learn about UTool's mission, product philosophy, hybrid local-first architecture, and how the platform is developed and maintained.",
  canonicalPath: "/about",
});

export default function AboutPage() {
  const founder = authors["satyajit-mishra"];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-16">
        {/* Header */}
        <div className="space-y-4 max-w-2xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            About UTool
          </Badge>
          <h1 className="text-display-sm md:text-display-md font-extrabold tracking-tight text-foreground leading-tight">
            One practical workspace for everyday digital work.
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            UTool was built to replace cluttered, pop-up-heavy single-purpose utility sites with a unified, reliable workspace. Whether you need to merge a PDF, compress an image, format JSON, or extract text from a scan, our goal is to provide fast, predictable tools in one place.
          </p>
        </div>

        {/* Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <GlassCard className="p-6 space-y-3" hover={false}>
            <div className="h-9 w-9 items-center justify-center rounded-xl bg-primary/5 text-primary flex">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-bold text-foreground">Local-First Where Possible</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Core PDF, image, text, color, security, calculator, and formatting tools run directly in your browser using JavaScript and WebAssembly. Your files stay in local browser memory for these operations.
            </p>
          </GlassCard>

          <GlassCard className="p-6 space-y-3" hover={false}>
            <div className="h-9 w-9 items-center justify-center rounded-xl bg-primary/5 text-primary flex">
              <Cpu className="h-5 w-5" />
            </div>
            <h2 className="text-sm font-bold text-foreground">Transparent Cloud-Assisted Features</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Capabilities that require heavy inference or network resolution—such as OCR, AI text/code assistance, background removal, speech transcription, and URL shortening—use secure server-side APIs and are clearly labeled.
            </p>
          </GlassCard>
        </div>

        {/* Founder Section */}
        <section className="space-y-6">
          <h2 className="text-h3 font-bold text-foreground flex items-center gap-2">
            <User className="h-5.5 w-5.5 text-primary" />
            Product Philosophy &amp; Development
          </h2>
          <GlassCard className="p-8 flex flex-col md:flex-row gap-8 items-start bg-muted/10">
            <div className="h-20 w-20 rounded-3xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white font-black text-display-xs flex items-center justify-center shadow-md shrink-0">
              SM
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">{founder.name}</h3>
                <p className="text-[10px] font-bold text-primary uppercase tracking-widest mt-0.5">{founder.role}</p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                UTool started in 2026 to solve a simple frustration: accomplishing routine document, image, and developer tasks meant bouncing between dozens of unfamiliar websites with aggressive pop-ups and unclear data practices.
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                By combining modern browser runtimes (for local client-side execution) with Next.js and Firebase infrastructure (for accounts, quotas, and optional AI/OCR APIs), UTool delivers a consistent workspace that is actively maintained and documented.
              </p>

              <div className="flex flex-wrap gap-4 pt-2">
                {founder.linkedin && (
                  <a href={founder.linkedin} target="_blank" rel="noopener noreferrer" className="text-caption text-primary hover:underline font-semibold">LinkedIn Profile</a>
                )}
                {founder.github && (
                  <a href={founder.github} target="_blank" rel="noopener noreferrer" className="text-caption text-primary hover:underline font-semibold">GitHub Profile</a>
                )}
                {founder.website && (
                  <a href={founder.website} target="_blank" rel="noopener noreferrer" className="text-caption text-primary hover:underline font-semibold">Personal Website</a>
                )}
              </div>
            </div>
          </GlassCard>
        </section>

        {/* Company & Support Information */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-border/40 pt-12">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <Award className="h-4.5 w-4.5 text-primary" />
              Platform Operations
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              UTool is developed and maintained as an independent web utility platform. Free access is supported by non-intrusive advertising on eligible content pages and optional Pro subscriptions.
            </p>
            <div className="text-[10px] font-mono text-muted-foreground/80 space-y-1 bg-card/40 p-4 border border-border rounded-xl">
              <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Barasat Kulpi Road, West Bengal, India</p>
              <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> healgodse@gmail.com</p>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold text-foreground">Helpful Links</h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li><Link href="/tools" className="text-primary hover:underline">Explore Live Tools</Link></li>
              <li><Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-primary hover:underline">Terms of Service</Link></li>
              <li><Link href="/disclaimer" className="text-primary hover:underline">Disclaimer</Link></li>
              <li><Link href="/contact" className="text-primary hover:underline">Contact Support</Link></li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
