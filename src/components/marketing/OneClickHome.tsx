"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TOOL_REGISTRY, FUNCTIONAL_SLUGS } from "@/config/tool-registry";
import { AdSlot } from "@/components/ads/AdSlot";
import { AdPlacement } from "@/components/ads/AdPlacement";
import { useOneClickLang } from "@/context/OneClickLangContext";
import { toast } from "sonner";
import {
  Search,
  Mic,
  FileText,
  Image as ImageIcon,
  Code2,
  AlignLeft,
  Lock,
  Sparkles,
  Video,
  Calculator,
  RefreshCw,
  Palette,
  Globe,
  TrendingUp,
  FolderOpen,
  Wrench,
  ArrowRight,
  X,
} from "lucide-react";

const VERBS = ["do", "join", "shrink", "count", "tidy", "lock"];

const PLACEHOLDERS = [
  "join PDFs",
  "make photo smaller",
  "count words",
  "tidy JSON",
  "make a password",
];

const SEARCH_MSGS = [
  "Looking through our tools…",
  "Matching your words…",
  "Picking the best one for you…",
];

const QUICK_TRY = [
  { label: "Join PDFs", query: "merge pdf" },
  { label: "Shrink a photo", query: "compress image" },
  { label: "Count words", query: "word counter" },
  { label: "Make a password", query: "password generator" },
];

const MOST_USED = [
  {
    slug: "merge-pdf",
    name: "Join PDFs together",
    sub: "Merge PDF files",
    cat: "PDF",
  },
  {
    slug: "image-to-pdf",
    name: "Photos to PDF",
    sub: "JPG or PNG → PDF",
    cat: "PDF",
  },
  {
    slug: "image-compressor",
    name: "Make a photo smaller",
    sub: "Compress images",
    cat: "Image",
  },
  {
    slug: "json-formatter",
    name: "Tidy up JSON",
    sub: "Format & check JSON",
    cat: "Developer",
  },
  {
    slug: "word-counter",
    name: "Count words",
    sub: "Words & characters",
    cat: "Text",
  },
  {
    slug: "password-generator",
    name: "Make a strong password",
    sub: "Safe & random",
    cat: "Security",
  },
];

const SPOTLIGHT_SLUGS = [
  "merge-pdf",
  "image-to-pdf",
  "image-compressor",
  "json-formatter",
  "word-counter",
  "password-generator",
  "split-pdf",
  "sign-pdf",
  "qr-generator",
  "pdf-ocr",
  "background-remover",
];

const SPOTLIGHT_DURATION = 4500;

function getCategoryIcon(cat: string) {
  switch (cat) {
    case "PDF":
      return FileText;
    case "Image":
      return ImageIcon;
    case "Developer":
      return Code2;
    case "Text":
      return AlignLeft;
    case "Security":
      return Lock;
    case "AI":
      return Sparkles;
    case "Media":
      return Video;
    case "Calculators":
      return Calculator;
    case "Converters":
      return RefreshCw;
    case "Color":
      return Palette;
    case "SEO":
      return Globe;
    case "Finance":
      return TrendingUp;
    case "Documents":
      return FolderOpen;
    default:
      return Wrench;
  }
}

function scoreTool(
  tool: { name: string; description: string; category: string; slug: string; primaryTag: string },
  q: string
): number {
  const ws = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (ws.length === 0) return 1;
  const nm = tool.name.toLowerCase();
  const slugWords = tool.slug.replace(/-/g, " ").toLowerCase();
  const desc = tool.description.toLowerCase();
  const cat = tool.category.toLowerCase();
  const tag = (tool.primaryTag || "").toLowerCase();
  let total = 0;

  for (const w0 of ws) {
    const w = w0.length > 3 ? w0.replace(/s$/, "") : w0;
    let k = 0;
    if (nm.includes(w)) k += 5;
    if (slugWords.split(" ").includes(w) || tag === w) k += 4;
    else if (slugWords.includes(w)) k += 2;
    if (desc.includes(w)) k += 1;
    if (cat.includes(w)) k += 1;
    if (!k) return 0;
    total += k;
  }
  return total;
}

export function OneClickHome() {
  const router = useRouter();
  const { lang, t: copy, catLabel } = useOneClickLang();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toolsSectionRef = useRef<HTMLElement>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchMsgTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [inputValue, setInputValue] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchMsgIdx, setSearchMsgIdx] = useState(0);
  const [showBestMatch, setShowBestMatch] = useState(false);

  const [activeCat, setActiveCat] = useState("All");
  const [verbIdx, setVerbIdx] = useState(0);
  const [verbOut, setVerbOut] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [favSlugs, setFavSlugs] = useState<string[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);

  // Voice search state
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);

  // Drop-anywhere overlay + chooser modal
  const [dropActive, setDropActive] = useState(false);
  const [droppedFileInfo, setDroppedFileInfo] = useState<{
    name: string;
    extraCount: number;
    kind: "pdf" | "image";
    slugs: string[];
  } | null>(null);
  const dragDepthRef = useRef(0);

  // Spotlight carousel state
  const [spotIdx, setSpotIdx] = useState(0);
  const [spotSwap, setSpotSwap] = useState(false);
  const [spotPaused, setSpotPaused] = useState(false);
  const [spotHoverPaused, setSpotHoverPaused] = useState(false);
  const [spotProgress, setSpotProgress] = useState(0);
  const spotStartRef = useRef<number>(Date.now());
  const spotElapsedRef = useRef<number>(0);

  // Only show real, non-variant live tools
  const liveTools = useMemo(() => {
    return TOOL_REGISTRY.filter(
      (t) =>
        t.isActive &&
        !t.intentVariant &&
        !t.parentToolSlug &&
        FUNCTIONAL_SLUGS.has(t.slug)
    );
  }, []);

  const spotlightTools = useMemo(() => {
    const picked = SPOTLIGHT_SLUGS.map((slug) =>
      liveTools.find((t) => t.slug === slug)
    ).filter((t): t is (typeof liveTools)[number] => Boolean(t));
    return picked.length > 0 ? picked : liveTools.slice(0, 8);
  }, [liveTools]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(liveTools.map((t) => t.category)));
    return ["All", ...unique];
  }, [liveTools]);

  // Check voice search support
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SR =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      setVoiceSupported(Boolean(SR));
    }
  }, []);

  // Load recent & favourite tools from localStorage
  useEffect(() => {
    try {
      const rawRec = localStorage.getItem("ut_recent");
      if (rawRec) {
        const parsed = JSON.parse(rawRec);
        if (Array.isArray(parsed)) {
          setRecentSlugs(parsed.filter((s) => typeof s === "string").slice(0, 3));
        }
      }
      const rawFav = localStorage.getItem("ut_fav");
      if (rawFav) {
        const parsedFav = JSON.parse(rawFav);
        if (Array.isArray(parsedFav)) {
          setFavSlugs(parsedFav.filter((s) => typeof s === "string"));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Rotating hero verb (English)
  useEffect(() => {
    if (lang !== "en") return;
    const iv = setInterval(() => {
      setVerbOut(true);
      setTimeout(() => {
        setVerbIdx((v) => (v + 1) % VERBS.length);
        setVerbOut(false);
      }, 300);
    }, 2200);
    return () => clearInterval(iv);
  }, [lang]);

  // Rotating search placeholder (English)
  useEffect(() => {
    if (lang !== "en") return;
    const id = setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 2500);
    return () => clearInterval(id);
  }, [lang]);

  // Clean up search timers on unmount
  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (searchMsgTimerRef.current) clearInterval(searchMsgTimerRef.current);
    };
  }, []);

  // Drop-a-file-anywhere listener on the homepage
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Boolean(e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files"));

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e) || droppedFileInfo) return;
      dragDepthRef.current += 1;
      setDropActive(true);
    };
    const onDragLeave = () => {
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setDropActive(false);
      }
    };
    const onDragOver = (e: DragEvent) => {
      if (hasFiles(e)) {
        e.preventDefault();
      }
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setDropActive(false);
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length === 0) return;
      const first = files[0];
      const isPdf = first.type === "application/pdf" || /\.pdf$/i.test(first.name);
      const isImg = first.type.startsWith("image/");
      if (!isPdf && !isImg) {
        toast.info("That file type isn't supported here yet. Try a PDF or photo.");
        return;
      }
      setDroppedFileInfo({
        name: first.name,
        extraCount: Math.max(0, files.length - 1),
        kind: isPdf ? "pdf" : "image",
        slugs: isPdf
          ? ["merge-pdf", "split-pdf", "sign-pdf"]
          : ["image-compressor", "image-to-pdf", "background-remover"],
      });
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [droppedFileInfo]);

  const goToSpot = useCallback(
    (nextIdx: number) => {
      if (spotlightTools.length === 0) return;
      const wrapped = (nextIdx + spotlightTools.length) % spotlightTools.length;
      setSpotSwap(true);
      spotElapsedRef.current = 0;
      spotStartRef.current = Date.now();
      setSpotProgress(0);
      setTimeout(() => {
        setSpotIdx(wrapped);
        setSpotSwap(false);
      }, 240);
    },
    [spotlightTools.length]
  );

  // Spotlight auto-rotate timer
  useEffect(() => {
    if (spotlightTools.length === 0) return;
    const iv = setInterval(() => {
      if (!spotPaused && !spotHoverPaused) {
        const elapsed = Date.now() - spotStartRef.current;
        spotElapsedRef.current = elapsed;
        setSpotProgress(Math.min(100, (elapsed / SPOTLIGHT_DURATION) * 100));
        if (elapsed >= SPOTLIGHT_DURATION) {
          goToSpot(spotIdx + 1);
        }
      } else {
        spotStartRef.current = Date.now() - spotElapsedRef.current;
      }
    }, 60);
    return () => clearInterval(iv);
  }, [spotPaused, spotHoverPaused, spotIdx, spotlightTools.length, goToSpot]);

  const recordRecent = (slug: string) => {
    try {
      const next = [slug, ...recentSlugs.filter((s) => s !== slug)].slice(0, 3);
      setRecentSlugs(next);
      localStorage.setItem("ut_recent", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleFav = (e: React.MouseEvent, slug: string) => {
    e.preventDefault();
    e.stopPropagation();
    const exists = favSlugs.includes(slug);
    const next = exists ? favSlugs.filter((s) => s !== slug) : [slug, ...favSlugs];
    setFavSlugs(next);
    try {
      localStorage.setItem("ut_fav", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    toast.success(exists ? "Removed from favourites" : "Saved to your favourites");
  };

  const recentTools = useMemo(() => {
    return recentSlugs
      .map((slug) => liveTools.find((t) => t.slug === slug))
      .filter((t): t is (typeof liveTools)[number] => Boolean(t));
  }, [recentSlugs, liveTools]);

  const favTools = useMemo(() => {
    return favSlugs
      .map((slug) => liveTools.find((t) => t.slug === slug))
      .filter((t): t is (typeof liveTools)[number] => Boolean(t));
  }, [favSlugs, liveTools]);

  const filteredTools = useMemo(() => {
    const q = appliedQuery.trim();
    const base = liveTools.filter((t) => {
      if (activeCat !== "All" && t.category !== activeCat) return false;
      if (!q) return true;
      return scoreTool(t, q) > 0;
    });
    if (q) {
      base.sort((a, b) => scoreTool(b, q) - scoreTool(a, q));
    }
    return base;
  }, [liveTools, activeCat, appliedQuery]);

  const runSearch = (rawQuery: string, shouldScroll = true) => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (searchMsgTimerRef.current) clearInterval(searchMsgTimerRef.current);

    const q = rawQuery.trim();
    setInputValue(rawQuery);
    setActiveCat("All");

    if (!q) {
      setAppliedQuery("");
      setIsSearching(false);
      setShowBestMatch(false);
      return;
    }

    setAppliedQuery(q);
    setIsSearching(true);
    setShowBestMatch(false);
    setSearchMsgIdx(0);

    if (shouldScroll) {
      toolsSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    const duration = 850;
    let step = 0;
    searchMsgTimerRef.current = setInterval(() => {
      step++;
      if (step < SEARCH_MSGS.length) {
        setSearchMsgIdx(step);
      }
    }, Math.floor(duration / 3));

    searchTimerRef.current = setTimeout(() => {
      if (searchMsgTimerRef.current) clearInterval(searchMsgTimerRef.current);
      setIsSearching(false);
      setShowBestMatch(true);
    }, duration);
  };

  const handleVoiceSearch = () => {
    const SR =
      typeof window !== "undefined" &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    if (!SR) {
      toast.info("Voice search isn't available in this browser. Typing works too.");
      return;
    }
    try {
      const rec = new SR();
      rec.lang = lang === "hi" ? "hi-IN" : lang === "bn" ? "bn-IN" : "en-IN";
      rec.interimResults = false;
      setListening(true);
      toast.message("Listening… say what you want to do");
      rec.onresult = (e: any) => {
        const transcript = e.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          runSearch(transcript, true);
        }
      };
      rec.onerror = (e: any) => {
        toast.info(
          /not-allowed|service/.test(e?.error || "")
            ? "Microphone isn't allowed here. Typing works too."
            : "Couldn't hear that. Please try again."
        );
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      toast.info("Voice isn't available right now.");
    }
  };

  const renderToolCard = (
    t: (typeof liveTools)[number],
    idx: number,
    opts?: { best?: boolean; animate?: boolean }
  ) => {
    const Icon = getCategoryIcon(t.category);
    const isFav = favSlugs.includes(t.slug);
    return (
      <Link
        key={t.slug}
        href={`/tools/${t.slug}`}
        onClick={() => recordRecent(t.slug)}
        style={
          opts?.animate
            ? { animationDelay: `${Math.min(idx, 8) * 50}ms` }
            : undefined
        }
        className={`group relative flex flex-col gap-3 rounded-[20px] border-2 bg-card p-5 pb-12 text-left shadow-[0_1px_0_hsl(var(--border))] transition-colors hover:border-[#5a36f0] ${
          opts?.animate ? "utool-card-pop" : ""
        } ${opts?.best ? "border-[#5a36f0]" : "border-transparent"}`}
      >
        {opts?.best && (
          <span className="absolute right-4 top-4 rounded-[8px] bg-[#e3f8ee] px-2.5 py-1 text-[12px] font-bold text-[#075a3d]">
            {copy.bestMatch}
          </span>
        )}
        <div className="grid h-[48px] w-[48px] place-items-center rounded-[14px] bg-muted text-[#5a36f0]">
          <Icon className="h-6 w-6" strokeWidth={2} />
        </div>
        <h3
          className="text-[19px] font-bold leading-snug text-foreground"
          style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
        >
          {t.name}
        </h3>
        <p className="line-clamp-2 text-[15px] text-muted-foreground">
          {t.description}
        </p>
        <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[15px] font-bold text-[#5a36f0]">
          {copy.open}{" "}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
        <button
          type="button"
          onClick={(e) => toggleFav(e, t.slug)}
          aria-label={isFav ? "Remove from favourites" : "Save to favourites"}
          title={isFav ? "Saved" : "Favourite"}
          className={`absolute bottom-3 right-3.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full text-[20px] leading-none transition-colors hover:bg-muted ${
            isFav ? "text-[#f0a500]" : "text-[#b9abff] hover:text-[#5a36f0]"
          }`}
        >
          {isFav ? "★" : "☆"}
        </button>
      </Link>
    );
  };

  const currentSpot = spotlightTools[spotIdx] || spotlightTools[0];
  const SpotIcon = currentSpot ? getCategoryIcon(currentSpot.category) : FileText;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─── FULL-SCREEN DROP OVERLAY ─── */}
      {dropActive && (
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-[#5a36f0]/92 p-6 text-center text-white">
          <div className="rounded-[32px] border-4 border-dashed border-white px-10 py-14 sm:px-16">
            <div
              className="text-[28px] sm:text-[34px] font-extrabold"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              {copy.dropTitle}
            </div>
            <span className="mt-2 block text-[18px] opacity-90">
              {copy.dropSub}
            </span>
          </div>
        </div>
      )}

      {/* ─── DROPPED FILE CHOOSER MODAL ─── */}
      {droppedFileInfo && (
        <div
          role="dialog"
          aria-label="Choose a tool for your file"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#14112b]/60 p-5"
          onClick={() => setDroppedFileInfo(null)}
        >
          <div
            className="w-full max-w-[460px] rounded-[24px] bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              className="text-[24px] font-bold text-foreground"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              {droppedFileInfo.kind === "pdf" ? copy.pdfFound : copy.photoFound}
            </h3>
            <p className="mt-1 text-[15px] text-muted-foreground">
              {droppedFileInfo.name}
              {droppedFileInfo.extraCount > 0 ? ` + ${droppedFileInfo.extraCount} more` : ""}.{" "}
              {copy.whatDo}
            </p>
            <div className="mt-4 space-y-2.5">
              {droppedFileInfo.slugs.map((slug) => {
                const tool = liveTools.find((x) => x.slug === slug);
                if (!tool) return null;
                const Icon = getCategoryIcon(tool.category);
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      recordRecent(slug);
                      setDroppedFileInfo(null);
                      router.push(`/tools/${slug}`);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[16px] border-2 border-transparent bg-background p-3.5 text-left font-bold text-foreground transition-colors hover:border-[#5a36f0]"
                  >
                    <div className="grid h-11 w-11 place-items-center rounded-[12px] bg-muted text-[#5a36f0]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span>{tool.name}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setDroppedFileInfo(null)}
              className="mt-4 cursor-pointer rounded-full border border-border bg-card px-4 py-2 text-[14px] font-medium text-foreground hover:border-[#5a36f0]"
            >
              {copy.cancel}
            </button>
          </div>
        </div>
      )}

      {/* ─── HERO ─── */}
      <section className="px-5 pt-12 pb-6 text-center md:pt-14">
        <div className="mx-auto max-w-[1120px]">
          <h1
            className="mx-auto text-[clamp(38px,6.4vw,72px)] font-extrabold leading-[1.02] tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            {lang === "en" ? (
              <>
                {copy.heroBefore}
                <em
                  className={`inline-block not-italic text-[#5a36f0] transition-all duration-300 ${
                    verbOut ? "opacity-0 -translate-y-3.5" : "opacity-100 translate-y-0"
                  }`}
                >
                  {VERBS[verbIdx]}
                </em>
                ?
              </>
            ) : (
              <em className="not-italic text-[#5a36f0]">{copy.heroFull}</em>
            )}
          </h1>
          <p className="mx-auto mt-4 mb-7 max-w-[560px] text-[18px] sm:text-[20px] text-muted-foreground leading-[1.5]">
            {copy.heroP}
          </p>

          {/* Search bar with Mic + Search button */}
          <div className="relative mx-auto max-w-[720px]" role="search">
            <Search
              className="pointer-events-none absolute left-[22px] top-1/2 h-[24px] w-[24px] -translate-y-1/2 text-[#5a36f0]"
              strokeWidth={2.4}
            />
            <input
              ref={searchInputRef}
              type="search"
              value={inputValue}
              onChange={(e) => {
                const val = e.target.value;
                setInputValue(val);
                if (!val.trim()) {
                  if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
                  if (searchMsgTimerRef.current) clearInterval(searchMsgTimerRef.current);
                  setAppliedQuery("");
                  setIsSearching(false);
                  setShowBestMatch(false);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  runSearch(inputValue, true);
                }
              }}
              autoComplete="off"
              aria-label="What do you want to do?"
              placeholder={lang === "en" ? `Try: ${PLACEHOLDERS[placeholderIdx]}` : copy.ph}
              className="h-[60px] sm:h-[68px] w-full rounded-[22px] border-2 border-border bg-card pl-[60px] pr-[156px] sm:pr-[190px] text-[18px] sm:text-[20px] text-foreground shadow-[0_10px_30px_-14px_rgba(90,54,240,0.35)] outline-none transition-colors focus:border-[#5a36f0]"
            />
            {voiceSupported && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Speak your search"
                className={`absolute right-[96px] sm:right-[122px] top-1/2 -translate-y-1/2 grid h-[42px] w-[42px] sm:h-[44px] sm:w-[44px] cursor-pointer place-items-center rounded-full border-0 transition-colors ${
                  listening
                    ? "utool-mag-wob bg-[#d33] text-white"
                    : "bg-muted text-[#5a36f0] hover:bg-[#ded6ff]"
                }`}
              >
                <Mic className="h-5 w-5" strokeWidth={2.2} />
              </button>
            )}
            <button
              type="button"
              onClick={() => runSearch(inputValue, true)}
              className="absolute right-[8px] sm:right-[10px] top-1/2 -translate-y-1/2 h-[44px] sm:h-[48px] cursor-pointer rounded-[14px] bg-[#5a36f0] px-4 sm:px-6 text-[15px] sm:text-[17px] font-bold text-white transition-colors hover:bg-[#4325c9]"
            >
              {copy.search}
            </button>
          </div>

          {/* Quick-try chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[15px] text-muted-foreground">
            <span>{copy.tryPrefix}</span>
            {QUICK_TRY.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => runSearch(item.query, true)}
                className="cursor-pointer rounded-full border border-border bg-card px-3.5 py-2 text-[15px] text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─── DISCOVER ROTATING SPOTLIGHT ─── */}
      {currentSpot && (
        <section className="px-5 pt-9 pb-2" id="spotSec">
          <div className="mx-auto max-w-[1120px]">
            <h2
              className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              {copy.spotH}
            </h2>
            <p className="mb-5 text-[16px] text-muted-foreground">{copy.spotS}</p>

            <div
              className="relative grid min-h-[280px] sm:min-h-[300px] grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5 overflow-hidden rounded-[28px] bg-[#1c1640] p-6 sm:p-9 text-white"
              aria-live="polite"
              onMouseEnter={() => setSpotHoverPaused(true)}
              onMouseLeave={() => setSpotHoverPaused(false)}
            >
              <div
                className={`flex flex-col justify-center gap-3 transition-all duration-300 ${
                  spotSwap ? "opacity-0 -translate-x-6" : "opacity-100 translate-x-0"
                }`}
              >
                <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#b9abff]">
                  {catLabel(currentSpot.category)}
                </span>
                <h3
                  className="text-[clamp(28px,4vw,44px)] font-bold leading-[1.05] text-white"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  {currentSpot.name}
                </h3>
                <p className="max-w-[440px] text-[18px] text-[#cfc8f5]">
                  {currentSpot.description}
                </p>
                <Link
                  href={`/tools/${currentSpot.slug}`}
                  onClick={() => recordRecent(currentSpot.slug)}
                  className="mt-2 inline-flex self-start items-center gap-2 rounded-[16px] bg-white px-7 py-4 text-[17px] font-bold text-[#1c1640] transition-colors hover:bg-[#e8e2ff]"
                >
                  {copy.tryBtn}
                </Link>
              </div>

              <div
                className={`order-first md:order-none grid place-items-center transition-all duration-300 ${
                  spotSwap ? "opacity-0 -translate-x-6" : "opacity-100 translate-x-0"
                }`}
              >
                <div
                  className="utool-orb relative grid h-[140px] w-[140px] md:h-[210px] md:w-[210px] place-items-center rounded-full text-white"
                  style={{
                    background:
                      "radial-gradient(circle at 30% 25%, #8d6bff, #5a36f0 60%, #3a1fb0)",
                  }}
                >
                  <div className="pointer-events-none absolute -inset-[18px] rounded-full border-2 border-dashed border-white/35" />
                  <i className="pointer-events-none absolute -top-[26px] left-1/2 -ml-2 h-4 w-4 rounded-full bg-white" />
                  <div className="utool-orb-inner grid h-[64px] w-[64px] md:h-[100px] md:w-[100px] place-items-center">
                    <SpotIcon className="h-[64px] w-[64px] md:h-[96px] md:w-[96px]" strokeWidth={1.6} />
                  </div>
                </div>
              </div>

              <div
                className="absolute bottom-0 left-0 h-[4px] bg-[#8d6bff] transition-[width] duration-75"
                style={{ width: `${spotProgress}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => goToSpot(spotIdx - 1)}
                aria-label="Previous"
                className="h-[46px] w-[46px] cursor-pointer rounded-full border-2 border-border bg-card text-[20px] font-bold text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
              >
                ‹
              </button>
              <div className="flex flex-1 flex-wrap items-center gap-2">
                {spotlightTools.map((t, k) => (
                  <button
                    key={t.slug}
                    type="button"
                    aria-label={t.name}
                    onClick={() => goToSpot(k)}
                    className={`h-3 cursor-pointer rounded-full border-0 p-0 transition-all ${
                      k === spotIdx ? "w-[34px] rounded-[8px] bg-[#5a36f0]" : "w-3 bg-[#c9bfff]"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => goToSpot(spotIdx + 1)}
                aria-label="Next"
                className="h-[46px] w-[46px] cursor-pointer rounded-full border-2 border-border bg-card text-[20px] font-bold text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
              >
                ›
              </button>
              <button
                type="button"
                onClick={() => setSpotPaused((p) => !p)}
                className="cursor-pointer rounded-[12px] border-2 border-border bg-card px-4 py-2.5 text-[15px] font-bold text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
              >
                {spotPaused ? copy.play : copy.pause}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ─── MOST-USED, ONE CLICK AWAY ─── */}
      <section className="px-5 py-9" id="start">
        <div className="mx-auto max-w-[1120px]">
          <h2
            className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            {copy.bigH}
          </h2>
          <p className="mb-5 text-[16px] text-muted-foreground">{copy.bigS}</p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {MOST_USED.map((item) => {
              const Icon = getCategoryIcon(item.cat);
              return (
                <Link
                  key={item.slug}
                  href={`/tools/${item.slug}`}
                  onClick={() => recordRecent(item.slug)}
                  className="flex items-center gap-4 rounded-[20px] border-2 border-transparent bg-card p-5 text-left shadow-[0_1px_0_hsl(var(--border)),0_12px_24px_-18px_rgba(40,20,120,0.4)] transition-colors hover:border-[#5a36f0]"
                >
                  <div className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[16px] bg-muted text-[#5a36f0]">
                    <Icon className="h-[26px] w-[26px]" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <strong
                      className="block truncate text-[19px] font-bold leading-[1.2] text-foreground"
                      style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                    >
                      {item.name}
                    </strong>
                    <span className="text-[15px] text-muted-foreground">{item.sub}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── FAVOURITES ─── */}
      {favTools.length > 0 && (
        <section className="px-5 py-9" id="favSec">
          <div className="mx-auto max-w-[1120px]">
            <h2
              className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              {copy.favH}
            </h2>
            <p className="mb-5 text-[16px] text-muted-foreground">{copy.favS}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {favTools.map((t, idx) => renderToolCard(t, idx))}
            </div>
          </div>
        </section>
      )}

      {/* ─── RECENT TOOLS ─── */}
      {recentTools.length > 0 && (
        <section className="px-5 py-9" id="recentSec">
          <div className="mx-auto max-w-[1120px]">
            <h2
              className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              {copy.recH}
            </h2>
            <p className="mb-5 text-[16px] text-muted-foreground">{copy.recS}</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentTools.map((t, idx) => renderToolCard(t, idx))}
            </div>
          </div>
        </section>
      )}

      {/* ─── ALL TOOLS ─── */}
      <section ref={toolsSectionRef} className="px-5 py-9" id="tools">
        <div className="mx-auto max-w-[1120px]">
          <h2
            className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            {copy.allH}
          </h2>
          <p className="mb-5 text-[16px] text-muted-foreground">
            {isSearching
              ? copy.searching
              : appliedQuery.trim()
              ? copy.cnt(filteredTools.length, appliedQuery.trim())
              : copy.rdy(liveTools.length)}
          </p>

          {!isSearching && (
            <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Tool categories">
              {categories.map((cat) => {
                const active = cat === activeCat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveCat(cat);
                      setShowBestMatch(false);
                    }}
                    className={`cursor-pointer whitespace-nowrap rounded-full border px-[18px] py-2.5 text-[16px] font-medium transition-colors ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-foreground hover:border-[#5a36f0] hover:text-[#5a36f0]"
                    }`}
                  >
                    {catLabel(cat)}
                  </button>
                );
              })}
            </div>
          )}

          {isSearching ? (
            <div role="status" className="rounded-[20px] border-2 border-border bg-card p-6">
              <div className="mb-4 flex items-center gap-3.5">
                <div className="utool-mag-wob grid h-12 w-12 place-items-center rounded-full bg-muted text-[#5a36f0]">
                  <Search className="h-6 w-6" strokeWidth={2.4} />
                </div>
                <div>
                  <b
                    className="block text-[20px] font-bold text-foreground"
                    style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                  >
                    {SEARCH_MSGS[searchMsgIdx]}
                  </b>
                  <small className="text-[14px] text-muted-foreground">
                    {copy.searchingFor(appliedQuery)}
                  </small>
                </div>
              </div>
              <div className="mb-4 h-2 overflow-hidden rounded-[6px] bg-muted">
                <i
                  className="utool-pbar-fill block h-full w-0 rounded-[6px]"
                  style={{ background: "linear-gradient(90deg, #5a36f0, #9a7dff)" }}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="utool-skeleton h-[96px] rounded-[16px]"
                    style={{ animationDelay: `${idx * 0.12}s` }}
                  />
                ))}
              </div>
            </div>
          ) : filteredTools.length === 0 ? (
            <div className="rounded-[20px] bg-card p-10 text-center text-muted-foreground shadow-[0_1px_0_hsl(var(--border))]">
              <b className="text-foreground">{copy.emptyTitle(appliedQuery)}</b>
              <br />
              {copy.emptySub}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredTools.map((t, idx) =>
                renderToolCard(t, idx, {
                  best: showBestMatch && appliedQuery.trim().length > 0 && idx === 0,
                  animate: showBestMatch,
                })
              )}
            </div>
          )}
        </div>
      </section>

      {/* Policy-compliant native ad slot separated from tool grids */}
      <div className="mx-auto max-w-[1120px] px-5 py-4 space-y-3">
        <AdSlot placement="home-native" />
        <AdPlacement position="sponsored-link" />
      </div>

      {/* ─── WHY UTOOL (TRUST STRIP) ─── */}
      <section className="px-5 py-9" id="why">
        <div className="mx-auto max-w-[1120px]">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {copy.trust.map(([title, desc], idx) => (
              <div key={idx} className="rounded-[20px] bg-[#1c1640] dark:bg-[#2c2560] p-6 text-white">
                <h3
                  className="mb-1.5 text-[22px] font-bold"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  {title}
                </h3>
                <p className="text-[15px] leading-[1.5] text-[#c9c2ee]">
                  {desc}
                  {idx === 0 && (
                    <>
                      {" "}
                      <Link href="/privacy" className="underline text-white hover:text-[#e8e2ff]">
                        Privacy Policy
                      </Link>
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS (3 SIMPLE STEPS) ─── */}
      <section className="px-5 py-9">
        <div className="mx-auto max-w-[1120px]">
          <h2
            className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            How UTool works
          </h2>
          <p className="mb-5 text-[16px] text-muted-foreground">
            Every core utility follows the same straightforward workflow across desktop and mobile browsers.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              {
                step: "1",
                title: "Find or drop your file",
                desc: "Type what you need in plain language—like “merge PDF” or “shrink photo”—or drag a PDF or image directly onto the page.",
              },
              {
                step: "2",
                title: "Adjust simple settings",
                desc: "Each tool clearly shows whether it runs locally in your browser or uses an HTTPS server API, with sensible defaults.",
              },
              {
                step: "3",
                title: "Download or copy instantly",
                desc: "Review your preview, save your file, or copy the output right away. Core utilities require no account or watermark.",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-[20px] border border-border bg-card p-6">
                <span className="mb-3 inline-grid h-8 w-8 place-items-center rounded-full bg-muted text-sm font-bold text-[#5a36f0]">
                  {item.step}
                </span>
                <h3
                  className="mb-1.5 text-[20px] font-bold text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  {item.title}
                </h3>
                <p className="text-[15px] leading-[1.55] text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── BROWSE BY CATEGORY HUBS ─── */}
      <section className="px-5 py-9">
        <div className="mx-auto max-w-[1120px]">
          <h2
            className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            Explore tool categories
          </h2>
          <p className="mb-5 text-[16px] text-muted-foreground">
            Each category hub explains which tool to pick, supported formats, use cases, and how your data is processed.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "PDF Tools",
                href: "/tools/pdf-tools",
                desc: "Merge, split, compress, protect, unlock, rotate, and convert PDF documents directly in your browser.",
              },
              {
                title: "Image Tools",
                href: "/tools/image-tools",
                desc: "Compress, resize, and convert JPG, PNG, WebP, and HEIC images for websites and online applications.",
              },
              {
                title: "Developer Tools",
                href: "/tools/developer-tools",
                desc: "Format JSON, SQL, and HTML, test regex patterns, decode JWTs, build cron rules, and inspect DNS/IP records.",
              },
              {
                title: "Text Tools",
                href: "/tools/text-tools",
                desc: "Count words and characters, change text case, compare drafts with Diff Checker, and clean messy lists.",
              },
              {
                title: "Media Tools",
                href: "/tools/media-tools",
                desc: "Trim clips, convert GIF to MP4, extract audio tracks, and generate captions inside one workspace.",
              },
              {
                title: "AI & OCR Tools",
                href: "/tools/ai-tools",
                desc: "Extract text from scanned PDFs and images, transcribe audio, and summarize documents via server-assisted APIs.",
              },
            ].map((hub) => (
              <Link
                key={hub.href}
                href={hub.href}
                className="flex flex-col gap-2 rounded-[20px] border-2 border-transparent bg-card p-5 shadow-[0_1px_0_hsl(var(--border))] transition-colors hover:border-[#5a36f0]"
              >
                <h3
                  className="text-[19px] font-bold text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  {hub.title}
                </h3>
                <p className="text-[15px] leading-[1.5] text-muted-foreground">{hub.desc}</p>
                <span className="mt-auto pt-1 text-[14px] font-bold text-[#5a36f0]">
                  Browse hub →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PRACTICAL GUIDES & TUTORIALS ─── */}
      <section className="px-5 py-9">
        <div className="mx-auto max-w-[1120px]">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
                style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
              >
                Practical guides &amp; tutorials
              </h2>
              <p className="text-[16px] text-muted-foreground">
                Step-by-step walkthroughs to get clean results without guesswork.
              </p>
            </div>
            <Link href="/blog" className="text-[15px] font-bold text-[#5a36f0] hover:underline">
              View all guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                slug: "how-to-compress-pdf-without-losing-readability",
                tag: "PDF Guide",
                title: "How to Compress a PDF Without Losing Readability",
                desc: "Learn why PDFs grow large, how to pick balanced compression, and what to check before uploading to portals.",
              },
              {
                slug: "how-to-reduce-image-size-for-online-applications",
                tag: "Image Guide",
                title: "How to Reduce Image Size for Online Applications",
                desc: "Understand resizing vs. compression and choose JPG, PNG, or WebP for crisp uploads under strict KB limits.",
              },
              {
                slug: "how-to-extract-text-from-scanned-documents-ocr",
                tag: "OCR Guide",
                title: "How to Extract Text from Scanned Documents with OCR",
                desc: "Prep clean scans, spot common OCR errors, and know when to avoid uploading sensitive documents.",
              },
              {
                slug: "how-browser-based-file-processing-works",
                tag: "Privacy & Tech",
                title: "How Browser-Based File Processing Works",
                desc: "See how WebAssembly and browser APIs run local tools—and how to verify network activity yourself.",
              },
            ].map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="flex flex-col gap-2 rounded-[20px] border-2 border-transparent bg-card p-6 shadow-[0_1px_0_hsl(var(--border))] transition-colors hover:border-[#5a36f0]"
              >
                <span className="text-[12px] font-bold uppercase tracking-wider text-[#5a36f0]">
                  {post.tag}
                </span>
                <h3
                  className="text-[20px] font-bold leading-snug text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  {post.title}
                </h3>
                <p className="text-[15px] leading-[1.5] text-muted-foreground">{post.desc}</p>
                <span className="mt-auto pt-1 text-[14px] font-bold text-[#5a36f0]">
                  Read guide →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FREQUENTLY ASKED QUESTIONS ─── */}
      <section className="px-5 py-9">
        <div className="mx-auto max-w-[1120px]">
          <h2
            className="mb-1.5 text-[28px] font-bold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
          >
            Frequently asked questions
          </h2>
          <p className="mb-5 text-[16px] text-muted-foreground">
            Clear answers about how UTool works, data privacy, and availability.
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[
              {
                q: "Do my files stay on my device?",
                a: "Yes for core browser-native tools—PDF merge, split, compress, image resizing/compression, text tools, JSON formatting, and password generation run in your browser memory. Server-assisted tools like OCR, background removal, transcription, and DNS/IP lookup transmit inputs over HTTPS solely to return your output.",
              },
              {
                q: "Do I need an account to use UTool?",
                a: "No. Most core utilities work immediately in guest mode with no sign-up required. An optional free account lets you track quotas, save history, and manage support tickets.",
              },
              {
                q: "Which browsers and devices are supported?",
                a: "UTool works in modern versions of Chrome, Firefox, Safari, and Edge on Windows, macOS, Linux, Android, and iOS—no desktop software installation needed.",
              },
              {
                q: "How is UTool supported?",
                a: "UTool is maintained as an independent online workspace supported by non-intrusive advertising on eligible content pages (via Google AdSense) and optional Pro subscriptions processed through Razorpay.",
              },
            ].map((item) => (
              <details
                key={item.q}
                className="rounded-[18px] border border-border bg-card px-5 py-4"
              >
                <summary className="cursor-pointer font-bold text-[16px] text-foreground">
                  {item.q}
                </summary>
                <p className="mt-2.5 text-[15px] leading-[1.55] text-muted-foreground">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ─── ABOUT UTOOL SUMMARY ─── */}
      <section className="px-5 pt-4 pb-12">
        <div className="mx-auto max-w-[1120px] rounded-[24px] border border-border bg-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <h2
              className="text-[24px] font-bold text-foreground"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              About UTool
            </h2>
            <p className="text-[15px] leading-[1.55] text-muted-foreground">
              UTool (utool.in) is built and maintained independently to replace cluttered, pop-up-heavy utility sites with one clean, documented workspace. Read our policies or contact support anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/about"
              className="rounded-[14px] border border-border bg-background px-4 py-2.5 text-[14px] font-bold text-foreground hover:border-[#5a36f0]"
            >
              About us
            </Link>
            <Link
              href="/privacy"
              className="rounded-[14px] border border-border bg-background px-4 py-2.5 text-[14px] font-bold text-foreground hover:border-[#5a36f0]"
            >
              Privacy
            </Link>
            <Link
              href="/contact"
              className="rounded-[14px] bg-[#5a36f0] px-4 py-2.5 text-[14px] font-bold text-white hover:bg-[#4325c9]"
            >
              Contact
            </Link>
          </div>
        </div>
      </section>

      {/* ─── COMPACT ROUND ? HELP BUTTON & POPOVER ─── */}
      <button
        type="button"
        onClick={() => setHelpOpen((prev) => !prev)}
        aria-label="Need help?"
        title="Need help?"
        className="fixed bottom-4 right-4 z-30 grid h-[54px] w-[54px] cursor-pointer place-items-center rounded-full bg-[#5a36f0] text-[26px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(90,54,240,0.7)] transition-colors hover:bg-[#4325c9]"
      >
        ?
      </button>

      {helpOpen && (
        <div
          role="dialog"
          aria-label="Quick help"
          className="fixed bottom-[80px] right-4 z-30 w-[min(340px,calc(100vw-32px))] rounded-[20px] border border-border bg-card p-5 shadow-[0_20px_50px_-10px_rgba(30,10,100,0.4)]"
        >
          <div className="mb-2 flex items-center justify-between">
            <h3
              className="text-[18px] font-bold text-foreground"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              {copy.helpTitle}
            </h3>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label="Close help"
              className="cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mb-2.5 text-[15px] text-muted-foreground">{copy.helpP1}</p>
          <p className="mb-4 text-[15px] text-muted-foreground">{copy.helpP2}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setHelpOpen(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
                searchInputRef.current?.focus();
              }}
              className="cursor-pointer rounded-[14px] bg-muted px-4 py-2.5 text-[14px] font-bold text-[#5a36f0] hover:bg-[#ded6ff]"
            >
              {copy.helpSearch}
            </button>
            <Link
              href="/contact"
              onClick={() => setHelpOpen(false)}
              className="rounded-[14px] border border-border px-4 py-2.5 text-[14px] font-semibold text-foreground hover:border-[#5a36f0]"
            >
              {copy.helpContact}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
