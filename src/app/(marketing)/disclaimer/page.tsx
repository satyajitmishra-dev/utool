import React from "react";
import { constructMetadata } from "@/utils/seo";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import Link from "next/link";

export const metadata = constructMetadata({
  title: "Disclaimer — Tool Limitations & Responsibility | utool",
  description: "Read the UTool Disclaimer regarding tool accuracy, AI/OCR outputs, financial calculators, and user verification responsibilities.",
  canonicalPath: "/disclaimer",
});

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <div className="space-y-3">
          <Badge variant="primary" className="inline-flex items-center gap-1">
            <AlertTriangle className="h-3.5 w-3.5" />
            Important Notice
          </Badge>
          <h1 className="text-display-sm font-extrabold tracking-tight text-foreground">
            Disclaimer
          </h1>
          <p className="text-xs text-muted-foreground">
            Last Updated: December 7, 2026.
          </p>
        </div>

        <div className="space-y-8 text-xs text-muted-foreground leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-primary" />
              1. General Information &amp; Tool Outputs
            </h2>
            <p>
              All utilities, converters, calculators, and guides provided on UTool (https://utool.in) are offered on an &ldquo;as is&rdquo; basis for general productivity and informational purposes. While we test our tools carefully, no automated conversion or browser-based utility can guarantee 100% accuracy across every input file or edge case.
            </p>
            <p>
              You are solely responsible for reviewing and verifying any processed PDF, image, code snippet, resume, or exported file before using it for legal, academic, business, or production purposes.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">2. AI, OCR &amp; Transcription Tools</h2>
            <p>
              AI-assisted tools (including OCR text extraction, summarization, writing assistants, code explanation, background removal, and speech-to-text transcription) rely on automated machine learning models. These outputs may contain errors, omissions, or misinterpretations and should always be human-reviewed before publication or reliance.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">3. Financial, Tax, Health &amp; Legal Calculators</h2>
            <p>
              Calculators on UTool—including EMI, GST, income tax, mortgage, compound interest, ROI, and calorie/BMI calculators—provide mathematical estimates based on the values you enter. They do not constitute financial, tax, investment, medical, or legal advice. Consult a qualified professional before making financial, tax, or health decisions.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">4. External Links &amp; Third-Party Services</h2>
            <p>
              UTool may link to external websites or integrate third-party processing APIs (such as payment processors, authentication, and AI/OCR services). We are not responsible for the content, availability, or practices of external third-party websites.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-foreground">5. Contact</h2>
            <p>
              If you spot an error or have questions about this disclaimer, please{" "}
              <Link href="/contact" className="text-primary hover:underline font-semibold">
                contact our support team
              </Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
