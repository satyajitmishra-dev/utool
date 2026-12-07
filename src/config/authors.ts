export interface Author {
  slug: string;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  experience: string[];
  linkedin?: string;
  github?: string;
  website?: string;
}

export const authors: Record<string, Author> = {
  "satyajit-mishra": {
    slug: "satyajit-mishra",
    name: "Satyajit Mishra",
    role: "Founder & Lead Architect",
    bio: "Satyajit Mishra is the founder and lead developer of UTool. He built UTool to provide a fast, unified online workspace where document, image, developer, and productivity utilities prioritize client-side browser processing whenever technically possible, with transparent disclosures for server-assisted features.",
    avatar: "SM",
    experience: [
      "Founder & Lead Developer at UTool (2026 - Present)",
      "Full Stack Engineer & WebAssembly Specialist",
    ],
    linkedin: "https://linkedin.com/in/satyajitmishra1",
    github: "https://github.com/satyajitmishra-dev",
    website: "https://satyajitmishra.me",
  },
  "utool-editorial": {
    slug: "utool-editorial",
    name: "UTool Editorial Team",
    role: "Product Documentation & Technical Guides",
    bio: "The UTool Editorial Team maintains technical documentation, practical workflow tutorials, and troubleshooting guides based on UTool's actual implemented features, browser runtimes, and server-assisted APIs.",
    avatar: "UT",
    experience: [
      "Technical documentation for UTool's browser-based and cloud-assisted tools",
      "Accuracy and privacy-transparency review across UTool guides",
    ],
    website: "https://utool.in/about",
  },
};

export function getAuthorByName(name: string): Author | undefined {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("satyajit")) return authors["satyajit-mishra"];
  if (lowerName.includes("utool") || lowerName.includes("editorial")) return authors["utool-editorial"];
  return authors["utool-editorial"];
}
