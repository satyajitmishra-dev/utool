import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { GlassCard } from "@/components/ui/glass-card";
import { ContactForm } from "@/components/marketing/ContactForm";
import { Mail, Clock, HelpCircle, Bug } from "lucide-react";
import Link from "next/link";

export const metadata = constructMetadata({
  title: "Contact UTool — Support & Inquiries",
  description: "Get in touch with the UTool team for technical support, bug reports, billing questions, or general inquiries.",
  canonicalPath: "/contact",
});

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-4xl mx-auto px-6 py-16 space-y-12">
        {/* Header */}
        <div className="space-y-4 max-w-xl">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <HelpCircle className="h-3 w-3" />
            Support Desk
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground leading-tight">
            How can we help you?
          </h1>
          <p className="text-body-sm text-muted-foreground leading-relaxed">
            Have a question about a tool, subscription billing, privacy practices, or spotted a bug? Send us a message below or email us directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <GlassCard className="p-6 space-y-4">
            <div className="h-8 w-8 items-center justify-center rounded-xl bg-primary/5 text-primary flex">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">General Support</h2>
              <p className="text-xs text-primary font-bold mt-1.5">healgodse@gmail.com</p>
              <p className="text-4xs text-muted-foreground mt-1">For account help, billing, and general questions.</p>
            </div>
          </GlassCard>

          <GlassCard className="p-6 space-y-4">
            <div className="h-8 w-8 items-center justify-center rounded-xl bg-primary/5 text-primary flex">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">Response Expectations</h2>
              <p className="text-xs text-foreground font-bold mt-1.5">1–2 Business Days</p>
              <p className="text-4xs text-muted-foreground mt-1">We review all support tickets and bug reports in the order received.</p>
            </div>
          </GlassCard>

          <GlassCard className="p-6 space-y-4">
            <div className="h-8 w-8 items-center justify-center rounded-xl bg-primary/5 text-primary flex">
              <Bug className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-foreground uppercase tracking-wider">Tool Feedback</h2>
              <p className="text-xs text-primary font-bold mt-1.5">
                <Link href="/support" className="hover:underline">Support Center →</Link>
              </p>
              <p className="text-4xs text-muted-foreground mt-1">Signed-in users can track ticket status inside their dashboard.</p>
            </div>
          </GlassCard>
        </div>

        {/* Interactive Contact Form */}
        <GlassCard className="p-6 sm:p-8 space-y-6" hover={false}>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">Send Us a Message</h2>
            <p className="text-xs text-muted-foreground">
              Please include the tool name and browser version if you are reporting a technical issue. Do not include sensitive passwords or confidential documents.
            </p>
          </div>
          <ContactForm />
        </GlassCard>

        {/* Entity Details */}
        <div className="border border-border rounded-3xl p-6 bg-card space-y-4 max-w-xl shadow-xs">
          <h3 className="text-sm font-bold text-foreground">UTool Contact Details</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            UTool is an online utility workspace providing browser-based document, image, developer, and productivity tools.
          </p>
          <div className="text-[10px] text-muted-foreground/80 font-mono space-y-1">
            <p><strong>Location:</strong> Barasat Kulpi Road, West Bengal, India</p>
            <p><strong>Support Email:</strong> healgodse@gmail.com</p>
          </div>
        </div>
      </div>
    </div>
  );
}
