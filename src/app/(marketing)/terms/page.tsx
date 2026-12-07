import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { Scale, FileText } from "lucide-react";
import Link from "next/link";

export const metadata = constructMetadata({
  title: "Terms of Service — UTool Usage Agreement",
  description: "Read the UTool Terms of Service covering acceptable use, user responsibilities, local and server-assisted tools, subscriptions, and limitations of liability.",
  canonicalPath: "/terms",
});

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        {/* Header */}
        <div className="space-y-3">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <Scale className="h-3.5 w-3.5" />
            Legal Agreement
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground">
            Terms of Service
          </h1>
          <p className="text-xs text-muted-foreground">
            Last Updated: December 7, 2026. Effective Immediately.
          </p>
        </div>

        {/* Content sections */}
        <div className="space-y-8 text-xs text-muted-foreground leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FileText className="h-4.5 w-4.5 text-primary" />
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using UTool (https://utool.in), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the website or its utilities.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">2. Acceptable Usage &amp; User Responsibilities</h2>
            <p>
              UTool grants you a personal, non-exclusive, revocable license to use our browser-based and server-assisted utilities for lawful personal or commercial tasks. You retain full ownership and responsibility for all files, text, and inputs you process.
            </p>
            <p>
              You represent that you have the necessary rights and authorization to process any document, image, audio, or URL you submit. You agree not to use UTool for unlawful content, malware distribution, phishing links, or automated scraping/abuse of our APIs and rate limits.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">3. File Processing &amp; Third-Party Integrations</h2>
            <p>
              Many core tools operate locally in your browser, while AI, OCR, background removal, transcription, URL shortening, and billing features rely on server-side APIs and third-party providers (such as Firebase, Razorpay, and AI/OCR APIs). We may enforce daily usage quotas or file size limits to maintain fair service availability.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">4. Subscription Tiers &amp; Billing</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Billing Cycle:</strong> Paid Pro plans are processed through Razorpay on the billing cycle shown at checkout.
              </li>
              <li>
                <strong>Cancellations:</strong> You may cancel your subscription at any time from your Billing Dashboard; access continues until the end of your current billing period.
              </li>
              <li>
                <strong>Refunds:</strong> Payments are non-refundable except where required by applicable law.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">5. Service Availability &amp; Limitation of Liability</h2>
            <p>
              UTool and all utilities are provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind. We do not guarantee uninterrupted availability or error-free output across every file format. You are responsible for verifying important outputs before use. To the maximum extent permitted by law, UTool shall not be liable for any indirect, incidental, or consequential damages arising from use of the service. See also our{" "}
              <Link href="/disclaimer" className="text-primary hover:underline">Disclaimer</Link>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">6. Contact Us</h2>
            <p>
              For questions about these Terms, please email{" "}
              <span className="text-primary font-semibold">healgodse@gmail.com</span> or visit our{" "}
              <Link href="/contact" className="text-primary hover:underline">Contact page</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
