export interface ToolInput {
  name: string;
  label: string;
  type: "text" | "textarea" | "select" | "slider" | "checkbox" | "file";
  placeholder?: string;
  options?: { label: string; value: string }[];
  default?: any;
  min?: number;
  max?: number;
  step?: number;
}

export interface ToolWorkflowStep {
  id: string;
  name: string;
  fields: string[];
}

export interface AIToolConfig {
  id: string;
  title: string;
  description: string;
  category: "Writing" | "Coding" | "Documents" | "Voice" | "Creative";
  iconTag: string;
  creditCost: number; // Base credit cost
  dynamicPricing?: boolean; // If true, cost calculated dynamically (e.g. per page or minute)
  supportedUploads?: string[]; // e.g. ["pdf", "image", "audio"]
  inputs: ToolInput[];
  workflowSteps?: ToolWorkflowStep[];
  promptTemplate: (inputs: Record<string, any>, context?: string) => string;
  toolbar: string[]; // e.g. ["clear", "paste", "save-draft"]
  resultActions: string[]; // e.g. ["copy", "download", "simplify", "rewrite", "translate"]
}

export const AI_TOOLS_REGISTRY: Record<string, AIToolConfig> = {
  "essay-writer": {
    id: "essay-writer",
    title: "Essay Writer",
    description: "Write essays on any topic with custom styles and lengths.",
    category: "Writing",
    iconTag: "PenTool",
    creditCost: 2,
    inputs: [
      { name: "topic", label: "Topic / Thesis Statement", type: "textarea", placeholder: "What is the essay about?", default: "" },
      {
        name: "essayType",
        label: "Essay Type",
        type: "select",
        options: [
          { label: "Research", value: "research" },
          { label: "Persuasive", value: "persuasive" },
          { label: "Narrative", value: "narrative" },
          { label: "Argumentative", value: "argumentative" }
        ],
        default: "persuasive"
      },
      {
        name: "educationLevel",
        label: "Education Level",
        type: "select",
        options: [
          { label: "High School", value: "high_school" },
          { label: "College", value: "college" },
          { label: "Graduate", value: "graduate" }
        ],
        default: "college"
      },
      {
        name: "tone",
        label: "Tone",
        type: "select",
        options: [
          { label: "Academic", value: "academic" },
          { label: "Formal", value: "formal" },
          { label: "Creative", value: "creative" }
        ],
        default: "academic"
      },
      {
        name: "length",
        label: "Length",
        type: "select",
        options: [
          { label: "Short (~500 words)", value: "short" },
          { label: "Medium (~1000 words)", value: "medium" },
          { label: "Long (~2000 words)", value: "long" }
        ],
        default: "medium"
      },
      {
        name: "language",
        label: "Language",
        type: "select",
        options: [
          { label: "English", value: "en" },
          { label: "Spanish", value: "es" },
          { label: "French", value: "fr" },
          { label: "German", value: "de" },
          { label: "Hindi", value: "hi" }
        ],
        default: "en"
      }
    ],
    workflowSteps: [
      { id: "topic", name: "Topic", fields: ["topic"] },
      { id: "style", name: "Type & Level", fields: ["essayType", "educationLevel"] },
      { id: "settings", name: "Format Settings", fields: ["tone", "length", "language"] }
    ],
    promptTemplate: (inputs) =>
      `Write a ${inputs.essayType} essay appropriate for a ${inputs.educationLevel} education level.\n` +
      `Topic: ${inputs.topic}\n` +
      `Tone: ${inputs.tone}\n` +
      `Length Target: ${inputs.length === "short" ? "500 words" : inputs.length === "long" ? "2000 words" : "1000 words"}.\n` +
      `Language: Output the essay entirely in language code: ${inputs.language}.`,
    toolbar: ["clear", "paste", "save-draft"],
    resultActions: ["copy", "download", "rewrite", "simplify", "translate", "continue"]
  },

  "paragraph-writer": {
    id: "paragraph-writer",
    title: "Paragraph Writer",
    description: "Generate highly engaging paragraphs on any topic.",
    category: "Writing",
    iconTag: "FileText",
    creditCost: 2,
    inputs: [
      { name: "topic", label: "Topic Description", type: "textarea", placeholder: "What should this paragraph discuss?", default: "" },
      { name: "keywords", label: "Keywords to Include", type: "text", placeholder: "e.g., technology, growth, future", default: "" },
      {
        name: "tone",
        label: "Tone",
        type: "select",
        options: [
          { label: "Professional", value: "professional" },
          { label: "Friendly", value: "friendly" },
          { label: "Formal", value: "formal" },
          { label: "Casual", value: "casual" }
        ],
        default: "professional"
      },
      {
        name: "length",
        label: "Length",
        type: "select",
        options: [
          { label: "Short (~100 words)", value: "short" },
          { label: "Medium (~200 words)", value: "medium" },
          { label: "Long (~350 words)", value: "long" }
        ],
        default: "medium"
      },
      { name: "language", label: "Language", type: "select", options: [{ label: "English", value: "en" }, { label: "Spanish", value: "es" }], default: "en" }
    ],
    workflowSteps: [
      { id: "details", name: "Details", fields: ["topic", "keywords"] },
      { id: "settings", name: "Settings", fields: ["tone", "length", "language"] }
    ],
    promptTemplate: (inputs) =>
      `Write a coherent paragraph about: ${inputs.topic}.\n` +
      `Include these keywords: ${inputs.keywords}.\n` +
      `Tone: ${inputs.tone}. Length: ${inputs.length}. Language: ${inputs.language}.`,
    toolbar: ["clear", "save-draft"],
    resultActions: ["copy", "download", "rewrite", "expand", "shorten"]
  },

  "grammar-checker": {
    id: "grammar-checker",
    title: "Grammar Checker",
    description: "Instantly check spelling, grammar, and style errors.",
    category: "Writing",
    iconTag: "FileCheck",
    creditCost: 1,
    inputs: [
      { name: "text", label: "Text to check", type: "textarea", placeholder: "Paste your text here...", default: "" },
      { name: "language", label: "Language", type: "select", options: [{ label: "English", value: "en" }, { label: "Spanish", value: "es" }], default: "en" }
    ],
    workflowSteps: [
      { id: "text", name: "Paste Text", fields: ["text", "language"] }
    ],
    promptTemplate: (inputs) =>
      `Act as a professional grammar checker. Analyze the following text in ${inputs.language} for spelling, punctuation, syntax, and stylistic errors.\n` +
      `Provide a corrected version, and list mistakes found with explanations.\n\n` +
      `Text:\n"${inputs.text}"`,
    toolbar: ["clear", "paste"],
    resultActions: ["copy", "explain", "accept"]
  },

  "text-simplifier": {
    id: "text-simplifier",
    title: "Text Simplifier",
    description: "Simplify complex articles or texts into easy-to-read content.",
    category: "Writing",
    iconTag: "Sliders",
    creditCost: 1,
    inputs: [
      { name: "text", label: "Original Text", type: "textarea", placeholder: "Paste complex text here...", default: "" },
      {
        name: "readingLevel",
        label: "Target Reading Level",
        type: "select",
        options: [
          { label: "Grade 1-5 (Child)", value: "child" },
          { label: "Grade 6-8 (Middle School)", value: "middle" },
          { label: "High School", value: "high" },
          { label: "Simple English", value: "simple" }
        ],
        default: "simple"
      },
      { name: "language", label: "Language", type: "select", options: [{ label: "English", value: "en" }, { label: "Spanish", value: "es" }], default: "en" }
    ],
    promptTemplate: (inputs) =>
      `Rewrite the following text to make it easy to understand for a reading level of "${inputs.readingLevel}".\n` +
      `Maintain the core message but simplify vocabulary and sentence structures.\n\n` +
      `Text:\n"${inputs.text}"`,
    toolbar: ["clear", "paste"],
    resultActions: ["copy", "download", "rewrite"]
  },

  "cover-letter": {
    id: "cover-letter",
    title: "Cover Letter Generator",
    description: "Create tailored, ATS-friendly cover letters.",
    category: "Writing",
    iconTag: "User",
    creditCost: 2,
    supportedUploads: ["pdf", "image"],
    inputs: [
      { name: "file", label: "Upload Resume (PDF/Image)", type: "file", default: null },
      { name: "jobDescription", label: "Job Description", type: "textarea", placeholder: "Paste job requirements...", default: "" },
      { name: "company", label: "Company Name", type: "text", placeholder: "e.g., Google", default: "" },
      { name: "tone", label: "Tone", type: "select", options: [{ label: "Professional", value: "professional" }, { label: "Enthusiastic", value: "enthusiastic" }], default: "professional" }
    ],
    workflowSteps: [
      { id: "resume", name: "Resume File", fields: ["file"] },
      { id: "job", name: "Job Details", fields: ["jobDescription", "company", "tone"] }
    ],
    promptTemplate: (inputs, resumeText) =>
      `Generate a highly tailored cover letter for the role at company "${inputs.company}".\n` +
      `Use the following Job Description to highlight relevant skills:\n${inputs.jobDescription}\n\n` +
      `Base the qualifications on the candidate's resume/details:\n${resumeText || "No resume uploaded. Generate general but professional cover letter."}\n\n` +
      `Tone: ${inputs.tone}.`,
    toolbar: ["clear"],
    resultActions: ["copy", "download", "rewrite"]
  },

  "code-generator": {
    id: "code-generator",
    title: "AI Code Generator",
    description: "Generate clean, optimized code in any language.",
    category: "Coding",
    iconTag: "FileCode",
    creditCost: 3,
    inputs: [
      { name: "requirements", label: "Requirements / Task description", type: "textarea", placeholder: "Describe what the code should do...", default: "" },
      {
        name: "language",
        label: "Programming Language",
        type: "select",
        options: [
          { label: "JavaScript", value: "javascript" },
          { label: "TypeScript", value: "typescript" },
          { label: "Python", value: "python" },
          { label: "Java", value: "java" },
          { label: "C#", value: "csharp" },
          { label: "HTML/CSS", value: "html_css" },
          { label: "SQL", value: "sql" }
        ],
        default: "javascript"
      },
      { name: "framework", label: "Framework (Optional)", type: "text", placeholder: "e.g. React, Next.js, Node", default: "" },
      {
        name: "difficulty",
        label: "Complexity / Style",
        type: "select",
        options: [
          { label: "Beginner (Simple & Documented)", value: "beginner" },
          { label: "Intermediate", value: "intermediate" },
          { label: "Advanced (Highly Optimized / Production)", value: "advanced" }
        ],
        default: "intermediate"
      },
      { name: "explainCode", label: "Include Line Explanation", type: "checkbox", default: true }
    ],
    workflowSteps: [
      { id: "reqs", name: "Requirements", fields: ["requirements"] },
      { id: "lang", name: "Language/Stack", fields: ["language", "framework"] },
      { id: "options", name: "Settings", fields: ["difficulty", "explainCode"] }
    ],
    promptTemplate: (inputs) =>
      `Generate high-quality ${inputs.language} code${inputs.framework ? ` using ${inputs.framework}` : ""}.\n` +
      `Task: ${inputs.requirements}\n` +
      `Difficulty style: ${inputs.difficulty}.\n` +
      `${inputs.explainCode ? "Include a brief line-by-line explanation, best practices, complexity, and security notes below the code block." : "Return ONLY the code block and a short explanation."}`,
    toolbar: ["clear", "paste"],
    resultActions: ["copy", "download", "explain", "improve"]
  },

  "code-explainer": {
    id: "code-explainer",
    title: "AI Code Explainer",
    description: "Understand code files instantly with details.",
    category: "Coding",
    iconTag: "Cpu",
    creditCost: 3,
    inputs: [
      { name: "code", label: "Paste Code", type: "textarea", placeholder: "Paste your code block here...", default: "" },
      { name: "language", label: "Language (Optional)", type: "text", placeholder: "e.g. JavaScript, Python", default: "" }
    ],
    promptTemplate: (inputs) =>
      `Analyze and explain the following ${inputs.language || ""} code block.\n` +
      `Provide:\n` +
      `1. A high-level overview of what the code does.\n` +
      `2. A line-by-line explanation.\n` +
      `3. Time and Space complexity analysis.\n` +
      `4. Critical improvement suggestions.\n\n` +
      `Code:\n\`\`\`\n${inputs.code}\n\`\`\``,
    toolbar: ["clear", "paste"],
    resultActions: ["copy", "download"]
  },

  "pdf-summarizer": {
    id: "pdf-summarizer",
    title: "PDF Summarizer",
    description: "Upload PDFs and extract core bullet points instantly.",
    category: "Documents",
    iconTag: "Layers",
    creditCost: 3,
    dynamicPricing: true, // Will cost more based on page counts (1 credit per 5 pages, base 3)
    supportedUploads: ["pdf"],
    inputs: [
      { name: "file", label: "Select PDF File", type: "file", default: null },
      {
        name: "focusArea",
        label: "Focus Area",
        type: "select",
        options: [
          { label: "General Summary", value: "general" },
          { label: "Key Insights & Facts", value: "insights" },
          { label: "Action Items & Todos", value: "action_items" }
        ],
        default: "general"
      }
    ],
    workflowSteps: [
      { id: "upload", name: "Upload PDF", fields: ["file"] },
      { id: "focus", name: "Summary Options", fields: ["focusArea"] }
    ],
    promptTemplate: (inputs, pdfText) =>
      `Analyze the following extracted PDF text and generate a summary focusing on: ${inputs.focusArea}.\n` +
      `Include:\n` +
      `- A concise executive summary.\n` +
      `- Key Insights (5 bullet points).\n` +
      `- Action Items and Decisions list.\n\n` +
      `Extracted Content:\n${pdfText}`,
    toolbar: ["clear"],
    resultActions: ["copy", "download"]
  },

  "image-ocr": {
    id: "image-ocr",
    title: "Image OCR",
    description: "Extract text from any images or photos and edit/translate it.",
    category: "Documents",
    iconTag: "Camera",
    creditCost: 2,
    supportedUploads: ["image"],
    inputs: [
      { name: "file", label: "Upload Image", type: "file", default: null },
      { name: "language", label: "OCR Recognition Language", type: "select", options: [{ label: "English", value: "en" }, { label: "Spanish", value: "es" }], default: "en" }
    ],
    workflowSteps: [
      { id: "upload", name: "Upload Image", fields: ["file", "language"] }
    ],
    promptTemplate: (inputs, extractedText) =>
      `The OCR engine extracted the following text:\n"${extractedText}"\n\n` +
      `Clean up any transcription typos, reconstruct readable paragraphs, and format the output beautifully.`,
    toolbar: ["clear"],
    resultActions: ["copy", "download", "rewrite", "translate"]
  },

  "meeting-notes": {
    id: "meeting-notes",
    title: "Meeting Notes Summarizer",
    description: "Convert meeting audio recordings into structured summaries.",
    category: "Documents",
    iconTag: "FileText",
    creditCost: 3,
    dynamicPricing: true, // Based on audio duration
    supportedUploads: ["audio"],
    inputs: [
      { name: "file", label: "Upload Audio File", type: "file", default: null },
      { name: "meetingType", label: "Meeting Type", type: "text", placeholder: "e.g. Daily Standup, Design Review", default: "General Meeting" }
    ],
    workflowSteps: [
      { id: "audio", name: "Upload Audio", fields: ["file"] },
      { id: "details", name: "Meeting Details", fields: ["meetingType"] }
    ],
    promptTemplate: (inputs, transcriptText) =>
      `Generate structured meeting notes from the following meeting transcript.\n` +
      `Meeting type: ${inputs.meetingType}\n\n` +
      `Output must include:\n` +
      `- Meeting Executive Summary\n` +
      `- Participants & Speakers Notes\n` +
      `- Action Items & Owners list\n` +
      `- Key Decisions made\n\n` +
      `Transcript:\n${transcriptText}`,
    toolbar: ["clear"],
    resultActions: ["copy", "download"]
  },

  "speech-to-text": {
    id: "speech-to-text",
    title: "Speech to Text",
    description: "Transcribe audio recordings into high-fidelity text files.",
    category: "Voice",
    iconTag: "Music",
    creditCost: 2,
    dynamicPricing: true, // Based on duration
    supportedUploads: ["audio"],
    inputs: [
      { name: "file", label: "Record/Select Audio File", type: "file", default: null }
    ],
    promptTemplate: (inputs, transcriptText) => transcriptText || "",
    toolbar: ["clear"],
    resultActions: ["copy", "download", "translate"]
  },

  "text-to-speech": {
    id: "text-to-speech",
    title: "Text to Speech",
    description: "Convert text to audio speech locally using Synthesis.",
    category: "Voice",
    iconTag: "Volume2",
    creditCost: 1,
    inputs: [
      { name: "text", label: "Text to Speak", type: "textarea", placeholder: "Type what you want to hear...", default: "" },
      { name: "voice", label: "Voice Select", type: "select", options: [], default: "default" }, // options populated dynamically
      { name: "speed", label: "Playback Speed", type: "slider", min: 0.5, max: 2, step: 0.1, default: 1 },
      { name: "pitch", label: "Pitch", type: "slider", min: 0.5, max: 2, step: 0.1, default: 1 },
      { name: "volume", label: "Volume", type: "slider", min: 0, max: 1, step: 0.1, default: 1 }
    ],
    promptTemplate: (inputs) => inputs.text,
    toolbar: ["clear"],
    resultActions: ["copy", "download"]
  },

  "prompt-generator": {
    id: "prompt-generator",
    title: "Image Prompt Generator",
    description: "Build premium prompts for Midjourney, DALL-E, and Stable Diffusion.",
    category: "Creative",
    iconTag: "Sparkles",
    creditCost: 2,
    inputs: [
      { name: "subject", label: "Main Subject", type: "text", placeholder: "e.g. astronaut on a horse", default: "" },
      {
        name: "style",
        label: "Art Style",
        type: "select",
        options: [
          { label: "Photography", value: "photography" },
          { label: "Anime / Manga", value: "anime" },
          { label: "3D Render / Unreal Engine", value: "unreal_3d" },
          { label: "UI / UX Interface Design", value: "ui_logo" },
          { label: "Architecture", value: "architecture" },
          { label: "Fantasy / Concept Art", value: "fantasy" }
        ],
        default: "photography"
      },
      { name: "lighting", label: "Lighting Conditions", type: "text", placeholder: "e.g. golden hour, cinematic", default: "cinematic lighting" },
      { name: "camera", label: "Camera/Lens Specs", type: "text", placeholder: "e.g. 85mm lens, f/1.8", default: "" },
      {
        name: "aspectRatio",
        label: "Aspect Ratio",
        type: "select",
        options: [
          { label: "1:1 (Square)", value: "1:1" },
          { label: "16:9 (Landscape)", value: "16:9" },
          { label: "9:16 (Portrait)", value: "9:16" },
          { label: "4:3 (Classic)", value: "4:3" }
        ],
        default: "16:9"
      }
    ],
    workflowSteps: [
      { id: "subject", name: "Subject", fields: ["subject"] },
      { id: "style", name: "Art Style", fields: ["style"] },
      { id: "camera", name: "Details", fields: ["lighting", "camera", "aspectRatio"] }
    ],
    promptTemplate: (inputs) =>
      `Construct a professional text-to-image generator prompt based on the following attributes:\n` +
      `Subject: ${inputs.subject}\n` +
      `Art Style: ${inputs.style}\n` +
      `Lighting: ${inputs.lighting}\n` +
      `Camera Settings: ${inputs.camera || "Auto"}\n` +
      `Aspect Ratio: --ar ${inputs.aspectRatio}\n\n` +
      `Provide a primary prompt, a list of descriptive tags, and a negative prompt list.`,
    toolbar: ["clear"],
    resultActions: ["copy", "download"]
  }
};
