import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOOL_REGISTRY } from "@/config/tool-registry";
import { CategoryHubLayout } from "@/components/layout/category-hub-layout";
import { getCategoryGuide } from "@/config/category-guides";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const categorySlug = slug.toLowerCase().replace("-tools", "");
  const category = Array.from(new Set(TOOL_REGISTRY.map(t => t.category)))
    .find(cat => cat.toLowerCase() === categorySlug || cat.toLowerCase() === slug.toLowerCase());

  if (!category) {
    return { title: "Category Not Found | Utool", robots: { index: false, follow: false } };
  }

  const guide = getCategoryGuide(category);

  return {
    title: `${guide.title} — Free Online Utilities | Utool`,
    description: guide.intro,
    alternates: {
      canonical: `https://utool.in/tools/${guide.slug}`,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function CategoryHubPage({ params }: Props) {
  const { slug } = await params;
  const categorySlug = slug.toLowerCase().replace("-tools", "");
  const category = Array.from(new Set(TOOL_REGISTRY.map(t => t.category)))
    .find(cat => cat.toLowerCase() === categorySlug || cat.toLowerCase() === slug.toLowerCase());

  if (!category) {
    notFound();
  }

  const guide = getCategoryGuide(category);

  return (
    <div className="pt-20">
      <CategoryHubLayout
        title={guide.title}
        description={guide.intro}
        canonicalUrl={`https://utool.in/tools/${guide.slug}`}
        categoryName={category}
        faqs={guide.faqs}
      />
    </div>
  );
}
