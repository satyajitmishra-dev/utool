import React from "react";
import Link from "next/link";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { Cpu, ShieldCheck, FileCode, Cloud } from "lucide-react";

export const metadata = constructMetadata({
  title: "How Browser-Based Processing Works | UTool",
  description: "Understand how UTool runs core PDF, image, text, and developer utilities inside your browser, and when optional cloud APIs are used for AI and OCR.",
  canonicalPath: "/why-local-processing",
});

export default function WhyLocalProcessingPage() {
  const mechanisms = [
    {
      icon: Cpu,
      title: "WebAssembly & Modern JavaScript",
      desc: "Libraries like pdf-lib and WebAssembly modules let your browser merge PDFs, manipulate structures, and compute checksums directly using your device CPU.",
    },
    {
      icon: FileCode,
      title: "Canvas & Web Crypto APIs",
      desc: "Built-in browser APIs handle image compression, format conversion (JPG/PNG/WebP), and cryptographically secure random password generation without sending inputs to a server.",
    },
    {
      icon: ShieldCheck,
      title: "Browser Memory Isolation",
      desc: "Local tools process files in browser tab memory. When you close or reload the tab, the temporary file data is released by your browser.",
    },
    {
      icon: Cloud,
      title: "Clear Labels for Cloud-Assisted Tools",
      desc: "When a task requires heavy AI inference or external network lookup (OCR, transcription, background removal, DNS/IP lookup), UTool labels the tool clearly as Server-Assisted.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-3xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Cpu className="h-3 w-3" />
            Architecture Guide
          </Badge>
          <h1 className="text-display-sm md:text-display-md font-extrabold tracking-tight text-foreground leading-tight">
            How Browser-Based Processing Works
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            UTool takes a practical hybrid approach: everyday utilities execute locally in your browser whenever modern web APIs can handle them reliably, while specialized AI, OCR, and lookup features use encrypted server APIs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mechanisms.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="rounded-2xl border border-border bg-card p-6 space-y-3">
                <div className="h-10 w-10 rounded-xl bg-muted text-primary flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-sm font-bold text-foreground">{m.title}</h2>
                <p className="text-xs text-muted-foreground leading-relaxed">{m.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border border-border rounded-3xl p-8 bg-card">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">Local Browser Tools</h2>
            <ul className="space-y-2 text-xs text-muted-foreground list-disc pl-4">
              <li>Merge PDF, Split PDF, Rotate PDF, Image to PDF, PDF to JPG</li>
              <li>Image Compressor, Image Resizer, WebP/PNG/JPG conversions</li>
              <li>Word Counter, Case Converter, Diff Checker, Text cleanup</li>
              <li>JSON Formatter, Regex Tester, Base64, Password Generator, Color tools</li>
            </ul>
          </div>
          <div className="space-y-3 md:border-l md:border-border md:pl-8">
            <h2 className="text-sm font-bold text-foreground">Server-Assisted Tools</h2>
            <ul className="space-y-2 text-xs text-muted-foreground list-disc pl-4">
              <li>PDF OCR &amp; Image OCR (text recognition from scans)</li>
              <li>AI Background Remover (image cutout API)</li>
              <li>Speech-to-Text, Subtitle Generator &amp; AI writing/code tools</li>
              <li>URL Shortener, DNS Lookup &amp; IP Lookup</li>
            </ul>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          For complete details on cookies, analytics, third-party services, and Google AdSense, review our{" "}
          <Link href="/privacy" className="text-primary underline">Privacy Policy</Link> and{" "}
          <Link href="/blog/how-browser-based-file-processing-works" className="text-primary underline">full technical guide</Link>.
        </p>
      </div>
    </div>
  );
}
