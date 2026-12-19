"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/use-auth";
import { useOneClickLang, OneClickLang } from "@/context/OneClickLangContext";

export function OneClickHeader() {
  const { user } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { lang, setLang, t } = useOneClickLang();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayName =
    user?.displayName?.split(" ")[0] || user?.email?.split("@")[0] || "Account";
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-[1120px] items-center justify-between px-5">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[26px] font-extrabold tracking-[-0.02em] text-foreground no-underline"
          style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
        >
          <i className="grid h-8 w-8 place-items-center rounded-[10px] bg-[#5a36f0] text-[19px] font-extrabold not-italic text-white">
            u
          </i>
          <span>
            utool<b className="text-[#5a36f0]">.</b>
          </span>
        </Link>

        <nav className="flex items-center gap-1.5" aria-label="Main navigation">
          <Link
            href="/#tools"
            className="hidden md:inline-block rounded-[12px] px-3.5 py-2.5 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {t.all}
          </Link>
          <Link
            href="/#why"
            className="hidden md:inline-block rounded-[12px] px-3.5 py-2.5 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {t.why}
          </Link>
          <Link
            href="/blog"
            className="hidden lg:inline-block rounded-[12px] px-3.5 py-2.5 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {t.blog}
          </Link>
          <Link
            href="/contact"
            className="hidden sm:inline-block rounded-[12px] px-3.5 py-2.5 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {t.help}
          </Link>

          {/* Language Selector */}
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as OneClickLang)}
            aria-label="Language"
            className="mr-0.5 max-w-[96px] sm:max-w-none cursor-pointer rounded-[12px] border border-border bg-card px-2.5 py-2 text-[14px] font-medium text-foreground outline-none focus:border-[#5a36f0]"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="bn">বাংলা</option>
          </select>

          {/* Dark Mode Toggle */}
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="mr-0.5 hidden sm:grid h-10 w-10 cursor-pointer place-items-center rounded-[12px] border border-border bg-card text-[18px] text-foreground transition-colors hover:border-[#5a36f0]"
          >
            {isDark ? "☀" : "☾"}
          </button>

          {/* Auth Button */}
          <Link
            href={user ? "/dashboard" : "/login"}
            className="rounded-[12px] border-2 border-[#5a36f0] px-3.5 sm:px-4 py-2 text-[14px] sm:text-[15px] font-bold text-[#5a36f0] transition-colors hover:bg-[#5a36f0] hover:text-white whitespace-nowrap"
          >
            {user ? `Hi, ${displayName}` : t.login}
          </Link>
        </nav>
      </div>
    </header>
  );
}
