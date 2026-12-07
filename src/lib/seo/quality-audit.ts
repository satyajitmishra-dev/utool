import { TOOL_REGISTRY, FUNCTIONAL_SLUGS } from "@/config/tool-registry";
import { blogPosts } from "@/config/blog-data";
import { getEnrichedToolContent } from "@/lib/tools/tool-content";
import { AD_POLICY_FORBIDDEN_PATHS } from "@/lib/ads/constants";

export interface QualityAuditIssue {
  url: string;
  type: "tool" | "blog" | "page" | "category";
  severity: "Critical" | "High" | "Medium" | "Low";
  category: "SEO" | "Content" | "AdSense" | "Functionality";
  message: string;
}

export interface QualityAuditReport {
  generatedAt: string;
  totalPagesAudited: number;
  totalPassing: number;
  totalNeedingImprovement: number;
  criticalCount: number;
  highCount: number;
  liveToolsCount: number;
  plannedToolsCount: number;
  noIndexVariantsCount: number;
  blogPostsCount: number;
  issues: QualityAuditIssue[];
}

export function runWebsiteQualityAudit(): QualityAuditReport {
  const issues: QualityAuditIssue[] = [];
  const seenTitles = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();

  let liveToolsCount = 0;
  let plannedToolsCount = 0;
  let noIndexVariantsCount = 0;

  const baseTools = TOOL_REGISTRY.filter((t) => !t.intentVariant);
  noIndexVariantsCount = TOOL_REGISTRY.length - baseTools.length;

  for (const tool of baseTools) {
    const url = `/tools/${tool.slug}`;
    const isLive = FUNCTIONAL_SLUGS.has(tool.slug);
    if (isLive) liveToolsCount++;
    else plannedToolsCount++;

    const title = tool.seoMeta?.title || "";
    const desc = tool.seoMeta?.description || "";
    const h1 = tool.seoMeta?.h1 || tool.name || "";

    if (!title) {
      issues.push({ url, type: "tool", severity: "High", category: "SEO", message: "Missing SEO page title." });
    } else if (seenTitles.has(title)) {
      issues.push({
        url,
        type: "tool",
        severity: "Medium",
        category: "SEO",
        message: `Duplicate SEO title shared with ${seenTitles.get(title)}.`,
      });
    } else {
      seenTitles.set(title, url);
    }

    if (!desc) {
      issues.push({ url, type: "tool", severity: "High", category: "SEO", message: "Missing meta description." });
    } else if (seenDescriptions.has(desc)) {
      issues.push({
        url,
        type: "tool",
        severity: "Medium",
        category: "SEO",
        message: `Duplicate meta description shared with ${seenDescriptions.get(desc)}.`,
      });
    } else {
      seenDescriptions.set(desc, url);
    }

    if (!h1) {
      issues.push({ url, type: "tool", severity: "Medium", category: "SEO", message: "Missing H1 heading." });
    }

    if (isLive) {
      const enriched = getEnrichedToolContent(tool);
      if (enriched.faqs.length < 4) {
        issues.push({
          url,
          type: "tool",
          severity: "Medium",
          category: "Content",
          message: `Only ${enriched.faqs.length} FAQs available (recommended 4+).`,
        });
      }
    } else {
      issues.push({
        url,
        type: "tool",
        severity: "Low",
        category: "Functionality",
        message: "Planned / Coming Soon tool (correctly set to noindex & ads disabled).",
      });
    }
  }

  // Audit Blog Posts
  const posts = Object.values(blogPosts);
  for (const post of posts) {
    const url = `/blog/${post.slug}`;
    if (!post.author) {
      issues.push({ url, type: "blog", severity: "High", category: "Content", message: "Missing author attribution." });
    }
    if (!post.description) {
      issues.push({ url, type: "blog", severity: "High", category: "SEO", message: "Missing meta description." });
    }
    if (!post.title) {
      issues.push({ url, type: "blog", severity: "High", category: "SEO", message: "Missing page title." });
    }
  }

  // Verify AdSense forbidden paths coverage
  const requiredForbidden = ["/admin", "/dashboard", "/login", "/signup", "/support", "/experience-test"];
  for (const reqPath of requiredForbidden) {
    if (!AD_POLICY_FORBIDDEN_PATHS.some((p) => reqPath.startsWith(p))) {
      issues.push({
        url: reqPath,
        type: "page",
        severity: "Critical",
        category: "AdSense",
        message: `Protected route ${reqPath} is missing from AD_POLICY_FORBIDDEN_PATHS.`,
      });
    }
  }

  const totalPagesAudited = baseTools.length + posts.length;
  const urlsWithCriticalOrHigh = new Set(
    issues.filter((i) => i.severity === "Critical" || i.severity === "High").map((i) => i.url)
  );

  const criticalCount = issues.filter((i) => i.severity === "Critical").length;
  const highCount = issues.filter((i) => i.severity === "High").length;
  const totalNeedingImprovement = urlsWithCriticalOrHigh.size;
  const totalPassing = Math.max(0, totalPagesAudited - totalNeedingImprovement);

  return {
    generatedAt: new Date().toISOString(),
    totalPagesAudited,
    totalPassing,
    totalNeedingImprovement,
    criticalCount,
    highCount,
    liveToolsCount,
    plannedToolsCount,
    noIndexVariantsCount,
    blogPostsCount: posts.length,
    issues,
  };
}
