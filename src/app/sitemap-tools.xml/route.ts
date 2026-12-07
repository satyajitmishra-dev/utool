import { siteConfig } from "@/config/site";
import { TOOL_REGISTRY, FUNCTIONAL_SLUGS } from "@/config/tool-registry";

export async function GET() {
  const baseUrl = siteConfig.url && !siteConfig.url.includes("localhost")
    ? siteConfig.url.replace(/\/$/, "")
    : "https://utool.in";

  // Only include live, canonical, non-variant tools in the XML sitemap.
  // Programmatic intent-variant pages and Planned/Coming Soon tools are excluded
  // to prevent thin/doorway content indexing issues.
  const indexableTools = TOOL_REGISTRY.filter(
    (t) =>
      t.isActive &&
      !t.noIndex &&
      !t.intentVariant &&
      FUNCTIONAL_SLUGS.has(t.slug)
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexableTools
  .map((t) => {
    return `  <url>
    <loc>${baseUrl}/tools/${t.slug}</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`;
  })
  .join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
export const dynamic = 'force-dynamic';
export const revalidate = 86400;
