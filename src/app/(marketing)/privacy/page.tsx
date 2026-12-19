import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, EyeOff, Lock } from "lucide-react";
import Link from "next/link";

export const metadata = constructMetadata({
  title: "Privacy Policy — Data Handling, Cookies & AdSense | utool",
  description: "Read UTool's Privacy Policy explaining local browser processing, server-assisted AI/OCR APIs, analytics, Google AdSense cookies, and your privacy rights.",
  canonicalPath: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        {/* Header */}
        <div className="space-y-3">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <EyeOff className="h-3 w-3" />
            Privacy &amp; Transparency
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground">
            Privacy Policy
          </h1>
          <p className="text-xs text-muted-foreground">
            Last Updated: December 19, 2026. Effective Immediately.
          </p>
        </div>

        {/* Content sections */}
        <div className="space-y-8 text-xs text-muted-foreground leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-primary" />
              1. How File Processing Works (Local vs. Server-Assisted)
            </h2>
            <p>
              <strong>Local Browser Tools:</strong> Core document, image, text, color, security, calculator, and developer utilities (such as PDF Merge, PDF Split, JSON Formatter, and Image Compressor) run locally inside your browser using JavaScript and WebAssembly. For these tools, your files remain in your device&apos;s browser memory and are not uploaded to UTool servers.
            </p>
            <p>
              <strong>Server-Assisted &amp; AI Tools:</strong> Specialized features—including OCR (PDF/Image OCR), AI writing/summarization/code tools, AI background removal, speech-to-text transcription, URL shortening, and DNS/IP lookups—transmit your submitted input over HTTPS to UTool&apos;s API routes and third-party processing providers solely to compute and return your requested output.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Lock className="h-4.5 w-4.5 text-primary" />
              2. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Account Data:</strong> When you create an account, we collect your email address, display name, and user ID via Firebase Authentication to manage your workspace, saved history, and quota limits.
              </li>
              <li>
                <strong>Billing Records:</strong> Optional Pro subscriptions are processed through Razorpay. We do not store full payment card numbers on our servers; Razorpay handles payment credentials and sends subscription confirmation webhooks to update your account tier.
              </li>
              <li>
                <strong>Link Shortener &amp; Support Data:</strong> Shortened URLs (destination URL, short code, creator UID, click count) and support tickets or tool reviews you submit are stored in Firestore / Upstash Redis to operate those features.
              </li>
              <li>
                <strong>Usage &amp; Error Telemetry:</strong> We collect aggregated usage counts, quota consumption, and error diagnostics to maintain service stability and prevent abuse.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">3. Cookies, Analytics &amp; Google AdSense</h2>
            <p>
              We use essential browser storage and cookies for authentication sessions, theme preferences, and consent choices. We also use analytics services (such as Google Analytics, Microsoft Clarity, and Vercel Analytics) to understand aggregate site performance and usability.
            </p>
            <p>
              <strong>Advertising (Google AdSense &amp; Optional Partner Networks):</strong> Third-party vendors, including Google, use cookies to serve ads based on a user&apos;s prior visits to this website or other websites. Google&apos;s use of advertising cookies enables it and its partners to serve ads to users based on their visit to UTool and/or other sites on the Internet. Where explicitly enabled by UTool administrators after consent, additional advertising partners (such as Adsterra) may display advertisements or clearly labeled sponsored links on eligible non-checkout, non-account pages. Non-essential advertising scripts wait for your advertising consent choice where required. Users may opt out of personalized advertising by visiting{" "}
              <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                Google Ads Settings
              </a>{" "}
              or{" "}
              <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                www.aboutads.info
              </a>. See our{" "}
              <Link href="/cookies" className="text-primary hover:underline">Cookies Policy</Link> to manage or withdraw consent anytime.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">4. Data Retention &amp; Third-Party Services</h2>
            <p>
              Temporary payloads sent to server-assisted AI/OCR APIs are processed only as needed to fulfill your request. Account records, saved resumes, short links, and support tickets remain stored until you delete them or request account deletion. Third-party infrastructure providers include Google Firebase, Razorpay, Upstash Redis, Resend (transactional email), and configured AI/OCR APIs.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">5. Your Rights &amp; Contact Information</h2>
            <p>
              Depending on your jurisdiction, you may request access to, correction of, or deletion of your account data, or withdraw cookie consent at any time. To exercise these rights or ask privacy questions, email{" "}
              <span className="text-primary font-semibold">healgodse@gmail.com</span> or use our{" "}
              <Link href="/contact" className="text-primary hover:underline">Contact page</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
