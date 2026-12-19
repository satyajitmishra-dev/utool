import React from "react";
import Link from "next/link";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { ShieldCheck, Lock, Key, Server } from "lucide-react";

export const metadata = constructMetadata({
  title: "Security Overview — Local-First & Transparent API Handling | UTool",
  description: "Learn how UTool handles file processing across browser-native tools, server-assisted AI/OCR APIs, Firebase Authentication, and HTTPS delivery.",
  canonicalPath: "/security",
});

export default function SecurityPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Security Center
          </Badge>
          <h1 className="text-display-sm md:text-display-md font-extrabold tracking-tight text-foreground leading-tight">
            Security &amp; transparent processing.
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            UTool prioritizes local browser processing wherever technically feasible and clearly discloses when a feature uses server-side APIs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GlassCard className="p-6 space-y-3" hover={false}>
            <div className="h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary flex">
              <Lock className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">Browser Sandbox</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Core PDF, image, text, color, security, calculator, and developer tools execute inside your browser sandbox via JavaScript and WebAssembly without uploading files.
            </p>
          </GlassCard>

          <GlassCard className="p-6 space-y-3" hover={false}>
            <div className="h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary flex">
              <Server className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">HTTPS APIs for AI/OCR</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Server-assisted tools (OCR, background removal, speech transcription, AI text tools, DNS/IP lookups) send inputs over HTTPS solely to return your output.
            </p>
          </GlassCard>

          <GlassCard className="p-6 space-y-3" hover={false}>
            <div className="h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary flex">
              <Key className="h-4.5 w-4.5" />
            </div>
            <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">Firebase Auth &amp; Headers</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Optional accounts use Firebase Authentication, HTTP security headers (HSTS, CSP, X-Content-Type-Options), and server-side quota checks.
            </p>
          </GlassCard>
        </div>

        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed max-w-3xl">
          <h2 className="text-base font-bold text-foreground">How Local Tools Work</h2>
          <p>
            Utilities such as Merge PDF, Split PDF, Image Compressor, JSON Formatter, Word Counter, Base64 Encoder, and Password Generator rely on client-side libraries (including <code>pdf-lib</code>, HTML5 Canvas, and the Web Crypto API). Closing or refreshing the browser tab clears active in-memory data.
          </p>
          <h2 className="text-base font-bold text-foreground">When Data Touches Our Servers</h2>
          <p>
            Features that cannot run purely client-side—such as AI writing/code assistants, OCR.space text extraction, Clipdrop background removal, Groq Whisper transcription, and shortened URL redirection—use encrypted server requests. Avoid submitting highly sensitive personal, legal, or regulated records to cloud-assisted AI tools. See our{" "}
            <Link href="/privacy" className="text-primary underline">Privacy Policy</Link> for full details.
          </p>
        </div>
      </div>
    </div>
  );
}
