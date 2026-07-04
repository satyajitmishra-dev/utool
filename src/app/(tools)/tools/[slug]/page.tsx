import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getMergedToolBySlug,
  getMergedToolRegistry,
} from "@/services/tool-lifecycle.service";
import { computeRelatedTools } from "@/lib/seo/internal-links";
import { ConverterLayout } from "@/components/tools/shared/converter/ConverterLayout";
import { ToolWorkspaceLayout } from "@/components/layout/ToolWorkspaceLayout";
import { generateSoftwareSchema, generateFAQSchema, generateBreadcrumbSchema } from "@/lib/seo/engine";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Cpu,
  Zap,
  Home,
  ChevronRight,
  LifeBuoy,
  AlertTriangle,
  BookOpen,
  Lock,
  Layers,
} from "lucide-react";

import { ToolWorkspaceClient } from "@/components/tools/tool-workspace-client";
import { ComingSoonWorkspace } from "@/components/tools/ComingSoonWorkspace";
import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/ads/AdSlot";
import { getImageConverterConfig } from "@/lib/image/registry";
import { ImageWorkspace } from "@/components/tools/shared/image";



interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getMergedToolBySlug(slug);
  
  if (!tool || tool.status === "Hidden") {
    return { title: 'Not Found' };
  }
  
  return {
    title: tool.seoMeta.title,
    description: tool.seoMeta.description,
    keywords: tool.seoMeta.keywords,
    openGraph: {
      title: tool.seoMeta.title,
      description: tool.seoMeta.description,
      type: 'website',
      url: `https://utool.in/tools/${slug}`,
    }
  };
}

export default async function ProgrammaticToolPage({ params }: Props) {
  const { slug } = await params;

  // 1. Check if tool exists in unified registry
  const tool = await getMergedToolBySlug(slug);
  if (!tool || tool.status === "Hidden") {
    notFound();
  }

  // Define structured JSON-LD schemas
  const appSchema = generateSoftwareSchema(tool as any);
  const faqSchema = generateFAQSchema(tool as any);
  const breadcrumbSchema = generateBreadcrumbSchema(tool as any);

  // Compute effective related tools
  const allMergedTools = await getMergedToolRegistry();
  const effectiveRelatedTools =
    tool.relatedTools && tool.relatedTools.length > 0
      ? tool.relatedTools
      : computeRelatedTools(tool, allMergedTools, 6);

  const isReady = tool.status === "Live" || tool.status === "Beta";
  const effectiveSlug = tool.parentToolSlug || slug;
  const imageConfig = getImageConverterConfig(effectiveSlug);

  const isSelfLayoutTool = tool.category === "Color" || tool.category === "Security" || tool.category === "AI";

  // 2. Wrap all layouts in the unified ToolWorkspaceLayout
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      {isSelfLayoutTool && isReady ? (
        <ToolWorkspaceClient slug={effectiveSlug} />
      ) : (
        <ToolWorkspaceLayout tool={tool} allTools={allMergedTools}>
          {imageConfig && isReady ? (
            <ImageWorkspace config={imageConfig} />
          ) : tool.isConverter && isReady ? (
            <ConverterLayout config={tool as any} hideWrapper={true} />
          ) : isReady ? (
            <ToolWorkspaceClient slug={effectiveSlug} />
          ) : (
            <ComingSoonWorkspace
              toolId={tool.slug}
              toolName={tool.name}
              completion={tool.completion ?? 0}
              expectedFeatures={tool.expectedFeatures}
            />
          )}
        </ToolWorkspaceLayout>
      )}
    </>
  );
}
