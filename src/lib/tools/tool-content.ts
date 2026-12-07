import { RegistryTool } from "@/types/tool-registry";

export type ProcessingMode = "local" | "server" | "hybrid";

export interface EnrichedToolContent {
  processingMode: ProcessingMode;
  processingBadge: string;
  intro: string;
  howItWorks: string[];
  useCases: { title: string; description: string }[];
  capabilities: { label: string; value: string }[];
  examples: { title: string; description: string }[];
  privacyExplanation: string;
  troubleshooting: { issue: string; cause: string; solution: string }[];
  faqs: { question: string; answer: string }[];
}

const SERVER_ONLY_SLUGS = new Set([
  "pdf-ocr",
  "image-ocr",
  "background-remover",
  "subtitle-generator",
  "speech-to-text",
  "text-to-speech",
  "essay-writer",
  "paragraph-writer",
  "grammar-checker",
  "text-simplifier",
  "cover-letter",
  "code-generator",
  "code-explainer",
  "pdf-summarizer",
  "meeting-notes",
  "prompt-generator",
  "url-shortener",
  "dns-lookup",
  "ip-lookup",
]);

const HYBRID_SLUGS = new Set([
  "media-workspace",
  "gif-to-mp4",
  "audio-converter",
  "video-trimmer",
  "resume-builder",
]);

export function getToolProcessingMode(tool: RegistryTool): ProcessingMode {
  const slug = tool.parentToolSlug || tool.slug;
  if (tool.category === "AI" || SERVER_ONLY_SLUGS.has(slug)) {
    return "server";
  }
  if (HYBRID_SLUGS.has(slug) || tool.category === "Media") {
    return "hybrid";
  }
  return "local";
}

function getDefaultUseCases(tool: RegistryTool): { title: string; description: string }[] {
  const name = tool.name;
  switch (tool.category) {
    case "PDF":
      return [
        {
          title: "Email & Portal Submissions",
          description: `Prepare clean PDF documents with ${name} before uploading to job portals, government forms, or email attachments.`,
        },
        {
          title: "Office & Client Documentation",
          description: "Organize invoices, signed agreements, and multi-page reports into ready-to-share PDFs.",
        },
        {
          title: "Academic & Study Workflows",
          description: "Manage lecture notes, scanned assignments, and research papers without installing desktop PDF suites.",
        },
      ];
    case "Image":
      return [
        {
          title: "Website & Blog Optimization",
          description: `Use ${name} to prepare lighter, properly sized images that load faster on web pages.`,
        },
        {
          title: "Application & Form Uploads",
          description: "Adjust image formats or file sizes to meet strict KB/MB portal requirements.",
        },
        {
          title: "Cross-Platform Sharing",
          description: "Ensure photos and graphics open cleanly across Windows, macOS, iOS, and Android.",
        },
      ];
    case "Developer":
      return [
        {
          title: "API Payload Inspection",
          description: `Use ${name} to validate, format, or inspect structured payloads during frontend and backend debugging.`,
        },
        {
          title: "Configuration & DevOps Checks",
          description: "Verify environment variables, cron schedules, or tokens before deploying changes.",
        },
        {
          title: "Code Cleanup & Documentation",
          description: "Standardize formatting and catch syntax errors quickly inside your browser.",
        },
      ];
    case "Text":
      return [
        {
          title: "Editorial & Content Drafting",
          description: `Check text structure, clean formatting, or compare revisions using ${name}.`,
        },
        {
          title: "Spreadsheet & List Cleanup",
          description: "Prepare clean text lists by removing duplicates, sorting lines, or stripping markup.",
        },
        {
          title: "SEO & Social Copy Prep",
          description: "Verify exact character and word limits before publishing titles, descriptions, or posts.",
        },
      ];
    case "AI":
      return [
        {
          title: "Document Digitization & Review",
          description: `Use ${name} to speed up reading, extraction, or drafting tasks on long or scanned inputs.`,
        },
        {
          title: "Drafting & Editing Assistance",
          description: "Generate structured starting drafts or plain-language explanations that you can refine.",
        },
        {
          title: "Workflow Automation",
          description: "Turn raw notes, audio, or screenshots into structured text ready for your workspace.",
        },
      ];
    case "Calculators":
    case "Finance":
      return [
        {
          title: "Quick Financial & Tax Estimates",
          description: `Run fast scenarios with ${name} to compare rates, totals, or percentages before committing.`,
        },
        {
          title: "Personal & Academic Planning",
          description: "Double-check formulas, dates, or ratios without building a spreadsheet from scratch.",
        },
        {
          title: "Client & Invoice Verification",
          description: "Confirm tax breakdowns, discounts, or payment schedules accurately.",
        },
      ];
    case "Color":
    case "Security":
      return [
        {
          title: "UI & Accessibility Verification",
          description: `Use ${name} to validate color values, contrast ratios, or security tokens during development.`,
        },
        {
          title: "Design System Consistency",
          description: "Convert between color models or generate consistent hashes and credentials.",
        },
        {
          title: "Pre-Release Audits",
          description: "Inspect accessibility or encoding details before shipping to production.",
        },
      ];
    default:
      return [
        {
          title: "Everyday Browser Productivity",
          description: `Complete ${name.toLowerCase()} tasks directly in your browser without installing extra software.`,
        },
        {
          title: "Quick File & Data Prep",
          description: "Prepare clean outputs ready for sharing, publishing, or importing into other tools.",
        },
        {
          title: "Cross-Device Access",
          description: "Run the same consistent workflow on desktop or mobile browsers.",
        },
      ];
  }
}

function getDefaultCapabilities(tool: RegistryTool, mode: ProcessingMode): { label: string; value: string }[] {
  const inputFmt = tool.supportedInputFormats?.length
    ? tool.supportedInputFormats.join(", ")
    : "Standard web inputs / browser-supported formats";
  const outputFmt = tool.supportedOutputFormats?.length
    ? tool.supportedOutputFormats.join(", ")
    : "Instant preview, copy, or file download";

  const modeLabel =
    mode === "local"
      ? "Local Browser Execution (JavaScript / WebAssembly)"
      : mode === "server"
      ? "Server-Assisted API Processing (HTTPS)"
      : "Hybrid (Local browser processing with optional server features)";

  return [
    { label: "Processing Architecture", value: modeLabel },
    { label: "Supported Inputs", value: inputFmt },
    { label: "Supported Outputs", value: outputFmt },
    {
      label: "Browser Compatibility",
      value: "Modern Chrome, Firefox, Safari, and Edge (Desktop & Mobile)",
    },
    {
      label: "Limits & Quotas",
      value:
        mode === "server"
          ? "Subject to daily free quota and server upload size limits"
          : "No artificial file count paywalls; bounded by your device's available browser memory",
    },
  ];
}

function getDefaultPrivacyExplanation(tool: RegistryTool, mode: ProcessingMode): string {
  if (tool.privacyExplanation) {
    return tool.privacyExplanation;
  }
  if (mode === "local") {
    return `${tool.name} runs locally inside your web browser using JavaScript and WebAssembly. Your input files or text are processed in your device's memory and are not uploaded to UTool's servers. Closing or refreshing the tab clears active in-memory data.`;
  }
  if (mode === "server") {
    return `${tool.name} uses server-side API processing to deliver its functionality. When you submit an input, it is transmitted over HTTPS to UTool's API endpoints (and any required third-party processing provider) solely to compute and return your result. Do not submit highly confidential, regulated, or sensitive personal data.`;
  }
  return `${tool.name} processes core operations locally in your browser wherever supported, while optional cloud or AI features transmit only the required request payload over HTTPS to return your output.`;
}

function getDefaultTroubleshooting(tool: RegistryTool, mode: ProcessingMode): { issue: string; cause: string; solution: string }[] {
  const common = [
    {
      issue: "Output button or preview does not update",
      cause: "Unsupported input format, empty required field, or a browser extension blocking scripts.",
      solution: "Verify your input matches the supported formats, ensure all required fields are filled, and retry in a standard browser window.",
    },
    {
      issue: "Processing feels slow or tab becomes unresponsive",
      cause:
        mode === "local"
          ? "Very large files can exhaust browser tab memory on older devices."
          : "Large payloads or slow network connections can delay server API responses.",
      solution:
        mode === "local"
          ? "Close unused browser tabs or split very large files into smaller batches."
          : "Check your internet connection and try a smaller file or shorter input.",
    },
  ];

  if (tool.category === "PDF") {
    common.push({
      issue: "PDF fails to load or throws an encryption error",
      cause: "The PDF is password-protected or has owner-level restrictions.",
      solution: "Use UTool's Unlock PDF tool with the document password first, then retry your operation.",
    });
  } else if (mode === "server") {
    common.push({
      issue: "Daily quota or rate limit message appears",
      cause: "Server-assisted AI and OCR tools enforce daily usage limits to prevent abuse.",
      solution: "Wait for your daily quota reset, sign in to track your allowance, or check Pro plan limits.",
    });
  }

  return common;
}

function getDefaultFaqs(tool: RegistryTool, mode: ProcessingMode): { question: string; answer: string }[] {
  if (tool.faqs && tool.faqs.length >= 4) {
    return tool.faqs;
  }
  const existing = tool.faqs ? [...tool.faqs] : [];
  const candidates: { question: string; answer: string }[] = [
    {
      question: `How does ${tool.name} handle my data and privacy?`,
      answer: getDefaultPrivacyExplanation(tool, mode),
    },
    {
      question: `Do I need to install software to use ${tool.name}?`,
      answer: `No. ${tool.name} runs directly in your web browser on Windows, macOS, Linux, iOS, and Android without requiring downloads or extensions.`,
    },
    {
      question: `Is ${tool.name} free to use?`,
      answer:
        mode === "server"
          ? `${tool.name} offers free daily usage within standard quota limits. Pro accounts unlock higher limits.`
          : `Yes, ${tool.name} is free to use in your browser for everyday tasks.`,
    },
    {
      question: `What should I do if ${tool.name} shows an error on my file?`,
      answer: `Check that your file is not corrupted, encrypted, or in an unsupported format. Refreshing the page or testing with a smaller file usually resolves browser memory issues.`,
    },
  ];

  for (const item of candidates) {
    if (existing.length >= 4) break;
    if (!existing.some((e) => e.question.toLowerCase() === item.question.toLowerCase())) {
      existing.push(item);
    }
  }
  return existing;
}

export function getEnrichedToolContent(tool: RegistryTool): EnrichedToolContent {
  const processingMode = getToolProcessingMode(tool);
  const processingBadge =
    processingMode === "local"
      ? "Browser-Native Processing"
      : processingMode === "server"
      ? "Server-Assisted API"
      : "Hybrid Processing";

  const intro =
    tool.intro ||
    `${tool.description} Built inside UTool's unified workspace so you can complete ${tool.name.toLowerCase()} tasks quickly without switching between cluttered websites.`;

  const howItWorks =
    tool.howItWorks && tool.howItWorks.length > 0
      ? tool.howItWorks
      : [
          `Open ${tool.name} and load your input file or paste your data into the workspace.`,
          "Adjust any available options or output settings to match your requirements.",
          "Run the tool and review the generated preview or output.",
          "Download the result or copy it directly to your clipboard.",
        ];

  const examples =
    tool.examples && tool.examples.length > 0
      ? tool.examples
      : getDefaultUseCases(tool).slice(0, 2);

  return {
    processingMode,
    processingBadge,
    intro,
    howItWorks,
    useCases: getDefaultUseCases(tool),
    capabilities: getDefaultCapabilities(tool, processingMode),
    examples,
    privacyExplanation: getDefaultPrivacyExplanation(tool, processingMode),
    troubleshooting: getDefaultTroubleshooting(tool, processingMode),
    faqs: getDefaultFaqs(tool, processingMode),
  };
}
