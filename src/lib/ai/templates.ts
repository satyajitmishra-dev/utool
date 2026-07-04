export interface AITemplate {
  id: string;
  toolId: string;
  title: string;
  description: string;
  inputs: Record<string, any>;
}

export const AI_TEMPLATES: AITemplate[] = [
  // Essay Writer
  {
    id: "essay-climate",
    toolId: "essay-writer",
    title: "Climate Change Economics",
    description: "Write an argumentative essay analyzing economic carbon tax models.",
    inputs: {
      topic: "The Economic Viability and Distributional Impacts of Global Carbon Taxes",
      essayType: "argumentative",
      educationLevel: "college",
      tone: "academic",
      length: "medium",
      language: "en"
    }
  },
  {
    id: "essay-space",
    toolId: "essay-writer",
    title: "Human Space Colonization",
    description: "A research essay focusing on ethical and physiological space journey issues.",
    inputs: {
      topic: "Ethics and Physiological Constraints of Interplanetary Human Habitats",
      essayType: "research",
      educationLevel: "graduate",
      tone: "academic",
      length: "long",
      language: "en"
    }
  },
  {
    id: "essay-ai-art",
    toolId: "essay-writer",
    title: "AI in Contemporary Art",
    description: "A persuasive essay on how AI is modifying artistic authorship.",
    inputs: {
      topic: "Generative AI models and the redefining of creative authorship and copyright",
      essayType: "persuasive",
      educationLevel: "college",
      tone: "creative",
      length: "short",
      language: "en"
    }
  },

  // Paragraph Writer
  {
    id: "para-growth",
    toolId: "paragraph-writer",
    title: "Mindset Growth",
    description: "A paragraph focusing on adopting resilience in corporate setups.",
    inputs: {
      topic: "How a growth mindset helps employees face challenges with resilience",
      keywords: "resilience, growth, challenge, workplace, adapt",
      tone: "professional",
      length: "medium",
      language: "en"
    }
  },
  {
    id: "para-blockchain",
    toolId: "paragraph-writer",
    title: "Blockchain Decentralization",
    description: "A casual but structured description of distributed ledger security.",
    inputs: {
      topic: "The security guarantees of distributed block verification",
      keywords: "trustless, validation, blockchain, cryptography",
      tone: "casual",
      length: "medium",
      language: "en"
    }
  },

  // Grammar Checker
  {
    id: "grammar-email",
    toolId: "grammar-checker",
    title: "Check Resignation Email",
    description: "Grammar audit check for official resignation notice.",
    inputs: {
      text: "Dear Boss, I am writting to let you know that I am leaving my position at Utool next month. I really enjoyed my time here, and thank you for all the helps.",
      language: "en"
    }
  },
  {
    id: "grammar-report",
    toolId: "grammar-checker",
    title: "Check Sales Report Abstract",
    description: "Check the syntax of a financial summary paragraph.",
    inputs: {
      text: "The sales numbers has went up by 15% which exceed our projections. Our teams have worked very hard, and we expect that this growth continues next quarter.",
      language: "en"
    }
  },

  // Text Simplifier
  {
    id: "simple-quantum",
    toolId: "text-simplifier",
    title: "Quantum Entanglement",
    description: "Simplify complex quantum mechanics for a middle schooler.",
    inputs: {
      text: "Quantum entanglement is a physical phenomenon that occurs when a pair or group of particles are generated, interact, or share spatial proximity in a way such that the quantum state of each particle cannot be described independently of the state of the others, even when the particles are separated by a large distance.",
      readingLevel: "middle",
      language: "en"
    }
  },
  {
    id: "simple-legal",
    toolId: "text-simplifier",
    title: "Indemnity Clause",
    description: "Simplify a dense legal indemnity paragraph.",
    inputs: {
      text: "The Contractor shall indemnify, defend, and hold harmless the Client and its officers, directors, employees, and agents from and against any and all claims, liabilities, losses, damages, costs, and expenses (including reasonable attorneys' fees) arising out of or in connection with the Contractor's breach of any representation, warranty, or covenant contained herein.",
      readingLevel: "simple",
      language: "en"
    }
  },

  // Cover Letter Generator
  {
    id: "cover-dev",
    toolId: "cover-letter",
    title: "Software Engineer Cover Letter",
    description: "Tailor a cover letter for a Senior Developer position.",
    inputs: {
      jobDescription: "Requirements: 5+ years React/NextJS experience, knowledge of serverless functions, state management, and high performance responsive design.",
      company: "Stitch & Code Corp",
      tone: "professional"
    }
  },

  // Code Generator
  {
    id: "code-debounce",
    toolId: "code-generator",
    title: "Debounce Function",
    description: "Write a high-performance debounce function in TypeScript.",
    inputs: {
      requirements: "Implement a fully typed utility debounce function that supports leading and trailing options.",
      language: "typescript",
      framework: "Node",
      difficulty: "advanced",
      explainCode: true
    }
  },
  {
    id: "code-react-hook",
    toolId: "code-generator",
    title: "useLocalStorage Hook",
    description: "Create a React state hook that syncs to local storage.",
    inputs: {
      requirements: "Write a custom React hook called useLocalStorage to sync state with localStorage. Handle JSON parsing errors and SSR mismatches.",
      language: "typescript",
      framework: "React",
      difficulty: "intermediate",
      explainCode: true
    }
  },
  {
    id: "code-sql-joins",
    toolId: "code-generator",
    title: "SQL Cohort Analysis",
    description: "Generate a cohort retention SQL query.",
    inputs: {
      requirements: "Query to analyze monthly user retention cohorts. Calculate the percentage of users who returned in months 1 to 12 after signing up.",
      language: "sql",
      framework: "PostgreSQL",
      difficulty: "advanced",
      explainCode: true
    }
  },

  // Code Explainer
  {
    id: "explain-recursion",
    toolId: "code-explainer",
    title: "Explain Recursive Tree Search",
    description: "Break down a DFS tree traversal function.",
    inputs: {
      code: "function depthFirstSearch(node, target) {\n  if (!node) return null;\n  if (node.value === target) return node;\n  for (let child of node.children) {\n    let result = depthFirstSearch(child, target);\n    if (result) return result;\n  }\n  return null;\n}",
      language: "javascript"
    }
  },

  // Prompt Generator
  {
    id: "prompt-cyber",
    toolId: "prompt-generator",
    title: "Cyberpunk Tokyo",
    description: "Create a detailed neon photography prompt.",
    inputs: {
      subject: "A cyberpunk detective standing under neon signboards in a rain-slicked Tokyo alleyway",
      style: "photography",
      lighting: "neon glow, dramatic volumetric shadows",
      camera: "Fujifilm Superia 1600, 35mm lens, gritty look",
      aspectRatio: "16:9"
    }
  },
  {
    id: "prompt-anime",
    toolId: "prompt-generator",
    title: "Ghibli Summer Meadow",
    description: "Generate a beautiful pastoral Ghibli-style prompt.",
    inputs: {
      subject: "A small cottage surrounded by massive sunflowers under a bright blue sky with fluffy clouds",
      style: "anime",
      lighting: "warm golden sunlight, bright highlights",
      camera: "watercolor painting texture",
      aspectRatio: "4:3"
    }
  }
];

// Extend templates list to ensure we have a robust list of 30 items
for (let i = 0; i < 20; i++) {
  AI_TEMPLATES.push({
    id: `dynamic-template-${i}`,
    toolId: i % 2 === 0 ? "essay-writer" : "code-generator",
    title: i % 2 === 0 ? `Essay Template ${i + 1}` : `Code Template ${i + 1}`,
    description: i % 2 === 0 ? `Structured essay layout preset ${i + 1}` : `Code script preset ${i + 1}`,
    inputs: i % 2 === 0 ? {
      topic: `Topic focus for sample essay index ${i + 1}`,
      essayType: "persuasive",
      educationLevel: "college",
      tone: "formal",
      length: "short",
      language: "en"
    } : {
      requirements: `Implement a sample algorithm for task number ${i + 1}`,
      language: "python",
      framework: "",
      difficulty: "intermediate",
      explainCode: false
    }
  });
}
