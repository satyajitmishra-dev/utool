import React from "react";
import Link from "next/link";
import { Container } from "@/components/ui/section";

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-14 bg-background relative z-10 mt-auto">
      <Container className="grid grid-cols-2 md:grid-cols-5 gap-10 text-left">
        <div className="space-y-3 col-span-2 md:col-span-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[22px] font-extrabold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            <i className="grid h-7 w-7 place-items-center rounded-[9px] bg-[#5a36f0] text-[16px] font-extrabold not-italic text-white">
              u
            </i>
            <span>
              utool<b className="text-[#5a36f0]">.</b>
            </span>
          </Link>
          <p className="text-xs text-muted-foreground leading-relaxed pt-1">
            A simple online workspace for everyday PDF, image, text, media, and developer tasks. Made to be used, not studied.
          </p>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-foreground mb-3.5">Explore</h4>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li><Link href="/about" className="hover:text-foreground transition-colors">About</Link></li>
            <li><Link href="/blog" className="hover:text-foreground transition-colors">Blog &amp; Guides</Link></li>
            <li><Link href="/editorial-policy" className="hover:text-foreground transition-colors">Editorial Policy</Link></li>
            <li><Link href="/authors" className="hover:text-foreground transition-colors">Authors</Link></li>
            <li><Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-foreground mb-3.5">Resources</h4>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li><Link href="/why-local-processing" className="hover:text-foreground transition-colors">How Processing Works</Link></li>
            <li><Link href="/tools" className="hover:text-foreground transition-colors">All Tools</Link></li>
            <li><Link href="/changelog" className="hover:text-foreground transition-colors">Changelog</Link></li>
            <li><Link href="/support" className="hover:text-foreground transition-colors">Support Center</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-foreground mb-3.5">Legal</h4>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li><Link href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
            <li><Link href="/disclaimer" className="hover:text-foreground transition-colors">Disclaimer</Link></li>
            <li><Link href="/security" className="hover:text-foreground transition-colors">Security</Link></li>
            <li><Link href="/cookies" className="hover:text-foreground transition-colors">Cookies Policy</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-foreground mb-3.5">Categories</h4>
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li><Link href="/tools/pdf-tools" className="hover:text-foreground transition-colors">PDF Tools</Link></li>
            <li><Link href="/tools/image-tools" className="hover:text-foreground transition-colors">Image Tools</Link></li>
            <li><Link href="/tools/developer-tools" className="hover:text-foreground transition-colors">Developer Tools</Link></li>
            <li><Link href="/tools/text-tools" className="hover:text-foreground transition-colors">Text Tools</Link></li>
            <li><Link href="/tools/ai-tools" className="hover:text-foreground transition-colors">AI &amp; OCR Tools</Link></li>
          </ul>
        </div>
      </Container>

      <Container className="border-t border-border mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>© {new Date().getFullYear()} UTool (utool.in). All rights reserved.</span>
        <span>Local-first browser tools · Transparent privacy</span>
      </Container>
    </footer>
  );
}
