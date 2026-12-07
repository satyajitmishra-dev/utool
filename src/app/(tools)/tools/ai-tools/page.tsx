import React from "react";
import { Metadata } from "next";
import { CategoryHubLayout } from "@/components/layout/category-hub-layout";

export const metadata: Metadata = {
  title: "AI Productivity, OCR & Transcription Tools | utool",
  description: "Extract text from scanned PDFs and images with OCR, transcribe audio, summarize documents, and draft content using UTool's server-assisted AI tools.",
  alternates: {
    canonical: "https://utool.in/tools/ai-tools",
  },
  openGraph: {
    title: "AI Productivity, OCR & Transcription Tools | utool",
    description: "Extract text from scanned PDFs and images with OCR, transcribe audio, and summarize documents.",
    url: "https://utool.in/tools/ai-tools",
  }
};

const faqs = [
  {
    q: "Is my data sent to external servers when using AI tools?",
    a: "Yes. Unlike UTool's local browser utilities, AI, OCR, and speech-to-text tools transmit your submitted input over HTTPS to UTool's API routes and third-party AI/OCR providers (such as OCR.space, Groq Whisper, and configured LLM services) solely to process your request and return the result."
  },
  {
    q: "Do I need to sign up to use UTool AI tools?",
    a: "You can try core tools immediately, subject to daily usage limits. Signing in allows you to track your quota and access higher limits on Pro plans."
  },
  {
    q: "Should I review AI and OCR outputs before using them?",
    a: "Yes. Automated OCR and AI-generated text can occasionally misread handwriting or produce inaccuracies, so always verify important outputs."
  }
];

export default function AIToolsCategoryPage() {
  return (
    <CategoryHubLayout
      title="AI Productivity Tools"
      description="Extract text from scanned PDFs and images, transcribe audio recordings, summarize long documents, and accelerate writing workflows with transparent server-assisted AI."
      canonicalUrl="https://utool.in/tools/ai-tools"
      categoryName="AI"
      faqs={faqs}
    />
  );
}
