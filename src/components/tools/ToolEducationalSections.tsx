"use client";

import React from "react";
import Link from "next/link";
import { RegistryTool } from "@/types/tool-registry";
import { getEnrichedToolContent } from "@/lib/tools/tool-content";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { ToolReviewsSection } from "@/components/support/tool-reviews-section";
import {
  Lock,
  AlertTriangle,
  BookOpen,
  ChevronRight,
  Cpu,
  Wrench,
  CheckCircle2,
} from "lucide-react";

interface ToolEducationalSectionsProps {
  tool: RegistryTool;
  allTools?: RegistryTool[];
}

export function ToolEducationalSections({
  tool,
  allTools = [],
}: ToolEducationalSectionsProps) {
  const enriched = getEnrichedToolContent(tool);
  const effectiveRelatedTools = (tool.relatedTools || []).filter(
    (relSlug) => relSlug !== tool.slug
  );

  return (
    <div className="space-y-12 border-t border-border pt-12">
      {/* B. How to Use */}
      {enriched.howItWorks.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase">
            How to Use {tool.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {enriched.howItWorks.map((step, idx) => (
              <div
                key={idx}
                className="border border-border rounded-2xl p-5 bg-card/40 relative shadow-2xs"
              >
                <span className="absolute top-4 right-4 text-3xl font-black text-muted-foreground/10">
                  {idx + 1}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/5 text-primary font-bold text-xs mb-3">
                  {idx + 1}
                </div>
                <p className="text-xs text-foreground font-semibold leading-relaxed">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Key Benefits (if authored) */}
      {tool.benefits && tool.benefits.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase">
            Key Benefits
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tool.benefits.map((benefit, idx) => (
              <div
                key={idx}
                className="border border-border rounded-2xl p-5 bg-card/40 space-y-2.5 shadow-2xs"
              >
                <h3 className="text-xs font-bold text-foreground uppercase">
                  {benefit.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {benefit.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* C. Real-World Use Cases */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase">
          Real-World Use Cases
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {enriched.useCases.map((uc, idx) => (
            <div
              key={idx}
              className="border border-border rounded-2xl p-5 bg-card/40 space-y-2 shadow-2xs"
            >
              <h3 className="text-xs font-bold text-foreground uppercase flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{uc.title}</span>
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {uc.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* D. Features & Capabilities */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase flex items-center gap-2">
          <Cpu className="h-5 w-5 text-primary" /> Features &amp; Capabilities
        </h2>
        <div className="border border-border rounded-2xl overflow-hidden bg-card/30">
          <dl className="divide-y divide-border">
            {enriched.capabilities.map((cap) => (
              <div
                key={cap.label}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-5 py-3.5 text-xs"
              >
                <dt className="font-bold text-foreground">{cap.label}</dt>
                <dd className="sm:col-span-2 text-muted-foreground">{cap.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Long Form Content (if authored) */}
      {tool.longFormContent && tool.longFormContent.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
          {tool.longFormContent.map((section, idx) => (
            <div key={idx} className="space-y-3">
              <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                {section.sectionTitle}
              </h3>
              {section.paragraphs.map((p, pIdx) => (
                <p
                  key={pIdx}
                  className="text-xs text-muted-foreground leading-relaxed"
                >
                  {p}
                </p>
              ))}
            </div>
          ))}
        </section>
      )}

      {/* E. Practical Examples */}
      {enriched.examples.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" /> Practical Examples
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enriched.examples.map((ex, idx) => (
              <div
                key={idx}
                className="border border-border rounded-2xl p-5 bg-card/40 space-y-2 shadow-2xs"
              >
                <h3 className="text-xs font-bold text-foreground uppercase">
                  {ex.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {ex.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* F. Privacy & Security */}
      <section className="space-y-4 max-w-4xl">
        <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase flex items-center gap-2">
          <Lock className="h-5 w-5 text-emerald-500" /> Privacy &amp; Security
        </h2>
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04] p-5 space-y-2">
          <p className="text-xs font-bold text-foreground">
            {enriched.processingBadge}
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {enriched.privacyExplanation}
          </p>
        </div>
      </section>

      {/* Common Mistakes (if authored) */}
      {tool.commonMistakes && tool.commonMistakes.length > 0 && (
        <section className="space-y-4 max-w-4xl">
          <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" /> Common Mistakes to Avoid
          </h2>
          <ul className="space-y-3">
            {tool.commonMistakes.map((mistake, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-xs text-muted-foreground"
              >
                <span className="flex-shrink-0 mt-0.5 h-4 w-4 rounded-full bg-amber-100 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 flex items-center justify-center text-[10px] font-bold">
                  {idx + 1}
                </span>
                <span>{mistake}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* I. Troubleshooting */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase flex items-center gap-2">
          <Wrench className="h-5 w-5 text-primary" /> Troubleshooting
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enriched.troubleshooting.map((item, idx) => (
            <div
              key={idx}
              className="border border-border rounded-2xl p-5 bg-card/30 space-y-2"
            >
              <h3 className="text-xs font-bold text-foreground">{item.issue}</h3>
              <p className="text-[11px] text-muted-foreground">
                <strong className="text-foreground">Cause:</strong> {item.cause}
              </p>
              <p className="text-[11px] text-muted-foreground">
                <strong className="text-foreground">Solution:</strong> {item.solution}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* G. FAQs & H. Related Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {enriched.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase">
              Frequently Asked Questions
            </h2>
            <FaqAccordion
              faqs={enriched.faqs.map((f) => ({ q: f.question, a: f.answer }))}
            />
          </section>
        )}

        {effectiveRelatedTools.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-extrabold tracking-tight text-foreground uppercase">
              Related Tools
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {effectiveRelatedTools.map((relSlug) => {
                const relTool = allTools.find((t) => t.slug === relSlug);
                if (!relTool) return null;
                return (
                  <Link
                    key={relSlug}
                    href={`/tools/${relSlug}`}
                    className="flex justify-between items-center border border-border hover:border-primary/25 rounded-2xl p-4 bg-card/30 hover:bg-muted/30 transition-all shadow-2xs"
                  >
                    <div className="min-w-0 pr-2">
                      <h3 className="text-xs font-bold text-foreground truncate">
                        {relTool.name}
                      </h3>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                        {relTool.description}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* User Reviews */}
      <ToolReviewsSection toolSlug={tool.slug} toolName={tool.name} />
    </div>
  );
}
