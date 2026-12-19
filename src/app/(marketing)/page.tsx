import React from "react";
import { constructMetadata } from "@/utils/seo";
import { OneClickHome } from "@/components/marketing/OneClickHome";

export const metadata = constructMetadata({
  title: "UTool — Do it in one click",
  description:
    "Just type what you want to do. Merge PDFs, shrink photos, tidy JSON, count words, generate passwords, and use 130+ live tools in one simple workspace.",
  canonicalPath: "/",
});

export default function LandingPage() {
  return <OneClickHome />;
}
