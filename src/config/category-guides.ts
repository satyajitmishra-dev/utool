export interface CategoryGuide {
  slug: string;
  categoryName: string;
  title: string;
  intro: string;
  problemsSolved: string[];
  howToChoose: string;
  useCases: { title: string; description: string }[];
  processingMode: "local" | "server" | "hybrid";
  privacyNote: string;
  faqs: { q: string; a: string }[];
  relatedCategories: { title: string; href: string; description: string }[];
}

export const CATEGORY_GUIDES: Record<string, CategoryGuide> = {
  PDF: {
    slug: "pdf-tools",
    categoryName: "PDF",
    title: "PDF Document Tools",
    intro:
      "Manage, merge, split, compress, protect, unlock, rotate, and convert PDF files directly in your web browser without installing heavy desktop software.",
    problemsSolved: [
      "Combining separate report chapters, invoices, or scanned pages into one organized PDF.",
      "Reducing oversized PDF file sizes to meet email attachment or government/university portal limits.",
      "Extracting specific page ranges or removing sensitive pages before sharing a document.",
      "Converting images (JPG, PNG, WebP, HEIC) into standardized PDFs or exporting PDF pages as images.",
    ],
    howToChoose:
      "Use Merge PDF to combine multiple files, Split PDF to extract pages, Compress PDF when your file exceeds upload limits, and Image to PDF / PDF to JPG when moving between document and image formats. For encrypted files, use Unlock PDF before merging or splitting.",
    useCases: [
      {
        title: "Job & Visa Applications",
        description: "Combine certificates, ID scans, and cover letters into a single compressed PDF under portal size caps.",
      },
      {
        title: "Finance & Invoicing",
        description: "Compile monthly receipts and client invoices into a single archive or add password protection before sending.",
      },
      {
        title: "Academic & Research Submissions",
        description: "Extract relevant chapters from large textbooks or convert lab photos into clean multi-page PDFs.",
      },
    ],
    processingMode: "local",
    privacyNote:
      "Core PDF operations (merging, splitting, compressing, rotating, protecting, and image-to-PDF conversion) run locally in your browser using JavaScript and WebAssembly. Your PDF files are not uploaded to a server for these operations. Note: PDF OCR uses our server-side OCR API when selected.",
    faqs: [
      {
        q: "Do I need to install Adobe Acrobat or desktop software?",
        a: "No. All UTool PDF utilities run directly in modern desktop and mobile browsers.",
      },
      {
        q: "Will merging or splitting a PDF reduce text sharpness?",
        a: "No. Merging and splitting copy existing page objects without re-rasterizing vector text or fonts.",
      },
      {
        q: "Can I process password-protected PDFs?",
        a: "Encrypted PDFs must be unlocked first using Unlock PDF (with the correct password) before other edits can be applied.",
      },
    ],
    relatedCategories: [
      { title: "Image Tools", href: "/tools/image-tools", description: "Compress, resize, and convert images before adding them to PDFs." },
      { title: "Resume Tools", href: "/tools/resume-tools", description: "Build and export clean, ATS-friendly PDF resumes." },
      { title: "AI & OCR Tools", href: "/tools/ai-tools", description: "Extract searchable text from scanned PDFs." },
    ],
  },
  Image: {
    slug: "image-tools",
    categoryName: "Image",
    title: "Image Optimization & Editing Tools",
    intro:
      "Compress, resize, convert, and prepare images for websites, online applications, and social platforms without sacrificing visual clarity.",
    problemsSolved: [
      "Shrinking large camera or screenshot files to pass strict upload limits on forms and CMS platforms.",
      "Converting modern formats like WebP or HEIC into widely compatible JPG or PNG files.",
      "Resizing images to exact pixel dimensions for thumbnails, avatars, and web performance.",
    ],
    howToChoose:
      "Use Image Compressor to reduce file weight while keeping dimensions, Image Resizer to change pixel width/height, and WebP Converter or HEIC to JPG when you need a different file format. For removing backgrounds, use Background Remover (server-assisted AI).",
    useCases: [
      {
        title: "Web Performance & Core Web Vitals",
        description: "Convert PNG/JPG assets to compressed WebP files to speed up page loads and reduce bandwidth.",
      },
      {
        title: "Online Form & Portal Uploads",
        description: "Resize and compress ID photos, signatures, or product shots to meet KB/MB limits.",
      },
      {
        title: "Cross-Device Compatibility",
        description: "Convert iPhone HEIC photos to standard JPGs for Windows, Android, and older web portals.",
      },
    ],
    processingMode: "hybrid",
    privacyNote:
      "Standard compression, resizing, and format conversions run in your browser using HTML5 Canvas and Web Workers. AI Background Remover sends the image over HTTPS to our server API (Clipdrop) solely to remove the background and return the result.",
    faqs: [
      {
        q: "Which image format should I choose for websites?",
        a: "WebP offers smaller file sizes with comparable visual quality to JPG and PNG. Use JPG for photographs and PNG when lossless transparency is required.",
      },
      {
        q: "Does compressing an image change its pixel dimensions?",
        a: "No. Compression reduces file size by optimizing encoding quality; use Image Resizer if you want to change width and height.",
      },
    ],
    relatedCategories: [
      { title: "PDF Tools", href: "/tools/pdf-tools", description: "Combine optimized images into a single PDF document." },
      { title: "Color Tools", href: "/tools/color-tools", description: "Check WCAG contrast and convert HEX, RGB, and HSL values." },
      { title: "Converters", href: "/tools/converters", description: "Convert between SVG, PNG, JPG, and data formats." },
    ],
  },
  Media: {
    slug: "media-tools",
    categoryName: "Media",
    title: "Video & Audio Media Tools",
    intro:
      "Trim video clips, extract audio tracks, convert animated GIFs to MP4, and generate subtitles inside one media workspace.",
    problemsSolved: [
      "Extracting clean audio from recorded lectures, webinars, or video clips.",
      "Trimming long recordings down to shareable highlights without opening a full NLE suite.",
      "Converting heavy animated GIFs into lightweight MP4 videos or generating text captions.",
    ],
    howToChoose:
      "Use Video Trimmer for cutting clips, Audio Converter or Media Workspace for audio extraction, GIF to MP4 for smaller web animations, and Subtitle Generator when you need speech-to-text captions.",
    useCases: [
      {
        title: "Content Repurposing",
        description: "Extract audio from video interviews or trim short clips for documentation and social sharing.",
      },
      {
        title: "Faster Web Animations",
        description: "Replace multi-megabyte GIFs with compact MP4 clips for tutorials and product demos.",
      },
    ],
    processingMode: "hybrid",
    privacyNote:
      "Basic trimming and container operations run in your browser where supported; AI transcription and subtitle generation send audio to our server API (Groq Whisper) to generate accurate text.",
    faqs: [
      {
        q: "What video and audio formats are supported?",
        a: "Common web formats including MP4, WebM, MOV, MP3, and WAV are supported depending on the specific tool and your browser's media codecs.",
      },
      {
        q: "Are my videos stored permanently?",
        a: "No. Local media tools keep files in browser memory, and server-assisted transcription only processes the audio needed to return your transcript.",
      },
    ],
    relatedCategories: [
      { title: "AI Tools", href: "/tools/ai-tools", description: "Transcribe speech and summarize extracted text." },
      { title: "Image Tools", href: "/tools/image-tools", description: "Optimize thumbnails and cover graphics." },
    ],
  },
  AI: {
    slug: "ai-tools",
    categoryName: "AI",
    title: "AI Writing, OCR & Productivity Tools",
    intro:
      "Extract text from scanned documents and images, transcribe speech, draft structured writing, and explain code using server-assisted AI models.",
    problemsSolved: [
      "Converting non-selectable scanned PDFs and photos into editable text with OCR.",
      "Transcribing spoken audio recordings into written notes or captions.",
      "Drafting cover letters, summarizing long documents, and explaining unfamiliar code snippets.",
    ],
    howToChoose:
      "Use PDF OCR or Image OCR for extracting text from scans/photos, Speech to Text for audio transcription, PDF Summarizer for condensing long documents, and Code Explainer / Grammar Checker for text and code workflows.",
    useCases: [
      {
        title: "Digitizing Paperwork",
        description: "Run OCR on scanned receipts, forms, or book pages to copy and edit the text.",
      },
      {
        title: "Developer & Study Assistance",
        description: "Summarize dense technical PDFs or get plain-English explanations of complex functions.",
      },
    ],
    processingMode: "server",
    privacyNote:
      "AI, OCR, and transcription tools require server-side processing. Your submitted text, image, or audio is transmitted over HTTPS to UTool's API routes and third-party AI/OCR providers (such as OCR.space, Groq Whisper, and configured LLM APIs) solely to generate your output. Avoid submitting highly sensitive personal or regulated data.",
    faqs: [
      {
        q: "Is my data sent to external servers when using AI tools?",
        a: "Yes. Unlike UTool's local browser utilities, AI, OCR, and speech-to-text tools send your input to server-side APIs to run model inference and return results.",
      },
      {
        q: "Should I verify AI-generated outputs?",
        a: "Always. AI outputs, summaries, and OCR extractions can contain inaccuracies and should be reviewed before professional or legal use.",
      },
    ],
    relatedCategories: [
      { title: "PDF Tools", href: "/tools/pdf-tools", description: "Prepare, merge, or split PDFs before running OCR." },
      { title: "Text Tools", href: "/tools/text-tools", description: "Count words, clean formatting, and compare text locally." },
    ],
  },
  Developer: {
    slug: "developer-tools",
    categoryName: "Developer",
    title: "Developer & Debugging Utilities",
    intro:
      "Format and validate JSON, SQL, HTML, and JavaScript, test regular expressions, build cron schedules, decode JWTs, and run network lookups in one workspace.",
    problemsSolved: [
      "Debugging minified API payloads, malformed JSON/YAML/XML, or complex SQL queries.",
      "Testing regex patterns and cron expressions before deploying to production.",
      "Inspecting JWT tokens, encoding Base64/URLs, and checking DNS/IP records.",
    ],
    howToChoose:
      "Use JSON Formatter/Validator for API payloads, Regex Tester for pattern matching, JWT Decoder for auth debugging, and DNS/IP Lookup when inspecting domain or network configuration.",
    useCases: [
      {
        title: "API & Config Debugging",
        description: "Validate JSON/ENV files, convert JSON to YAML/XML, and compare two JSON payloads side by side.",
      },
      {
        title: "Auth & Security Inspection",
        description: "Decode JWT headers and claims locally or compute SHA checksums.",
      },
    ],
    processingMode: "hybrid",
    privacyNote:
      "Formatters, validators, encoders, regex testers, and JWT decoders run locally in your browser. Network utilities like DNS Lookup and IP Lookup query server-side APIs to resolve public records.",
    faqs: [
      {
        q: "Are my JSON payloads or JWTs sent to a server?",
        a: "No. JSON formatting, validation, Base64 encoding, regex testing, and JWT decoding run entirely inside your browser.",
      },
      {
        q: "Which developer tools use the network?",
        a: "Only network lookup tools such as DNS Lookup and IP Lookup make server requests to query public DNS/IP data.",
      },
    ],
    relatedCategories: [
      { title: "Security Tools", href: "/tools/security-tools", description: "Generate passwords, Bcrypt hashes, and SHA-512 checksums." },
      { title: "SEO Tools", href: "/tools/seo-tools", description: "Generate meta tags and inspect web metadata." },
    ],
  },
  Text: {
    slug: "text-tools",
    categoryName: "Text",
    title: "Text Analysis & Formatting Tools",
    intro:
      "Count words and characters, convert text casing, compare differences, strip HTML tags, remove duplicate lines, and clean up copy instantly.",
    problemsSolved: [
      "Checking word, character, and line counts for essays, meta descriptions, and social posts.",
      "Cleaning messy lists by sorting lines, removing duplicates, or stripping HTML markup.",
      "Comparing two versions of text or code to spot exact additions and deletions.",
    ],
    howToChoose:
      "Use Word Counter for length checks, Diff Checker to compare two texts, Case Converter for capitalization styles, and Remove Duplicate Lines / Strip HTML Tags for list and markup cleanup.",
    useCases: [
      {
        title: "Writing & Editorial Review",
        description: "Track word counts, convert headline casing, and compare draft revisions with Diff Checker.",
      },
      {
        title: "Data & List Cleanup",
        description: "Deduplicate, sort, and run find-and-replace on large text lists in seconds.",
      },
    ],
    processingMode: "local",
    privacyNote:
      "All text utilities run 100% locally in your browser. Your drafts, lists, and snippets are never transmitted to any server.",
    faqs: [
      {
        q: "Is there a character limit for Word Counter or Diff Checker?",
        a: "There is no artificial server limit; performance depends only on your browser's available memory.",
      },
    ],
    relatedCategories: [
      { title: "Developer Tools", href: "/tools/developer-tools", description: "Format JSON, Markdown, and code." },
      { title: "AI Tools", href: "/tools/ai-tools", description: "Check grammar or summarize long text with AI." },
    ],
  },
  MediaFallback: {
    slug: "tools",
    categoryName: "Utilities",
    title: "Online Utilities",
    intro: "Practical browser-based utilities designed to simplify everyday tasks.",
    problemsSolved: ["Quickly completing common digital tasks without installing desktop apps."],
    howToChoose: "Browse the live tools below and select the utility that matches your task.",
    useCases: [{ title: "Everyday Productivity", description: "Handle quick conversions, calculations, and formatting in one place." }],
    processingMode: "hybrid",
    privacyNote: "Most core utilities run locally in your browser; any server-assisted feature is clearly noted on its tool page.",
    faqs: [],
    relatedCategories: [
      { title: "PDF Tools", href: "/tools/pdf-tools", description: "Merge, split, and compress PDFs." },
      { title: "Image Tools", href: "/tools/image-tools", description: "Compress, resize, and convert images." },
    ],
  },
};

export function getCategoryGuide(categoryName: string): CategoryGuide {
  if (CATEGORY_GUIDES[categoryName]) {
    return CATEGORY_GUIDES[categoryName];
  }
  const lower = categoryName.toLowerCase();
  const match = Object.values(CATEGORY_GUIDES).find(
    (g) => g.categoryName.toLowerCase() === lower || g.slug === lower
  );
  if (match) return match;

  return {
    ...CATEGORY_GUIDES.MediaFallback,
    slug: `${lower}-tools`,
    categoryName,
    title: `${categoryName} Tools`,
    intro: `Explore UTool's ${categoryName.toLowerCase()} utilities in a unified, distraction-free online workspace.`,
  };
}
