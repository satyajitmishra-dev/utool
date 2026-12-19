"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Sliders,
  LifeBuoy,
  Bug,
  Activity,
  Users,
  Tv,
  ShieldCheck,
  Search,
  Menu,
  X,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";

interface AdminShellProps {
  operatorName: string;
  operatorEmail: string;
  children: React.ReactNode;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "Operations" | "Users & Revenue" | "Quality";
  keywords: string[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
    group: "Operations",
    keywords: ["dashboard", "overview", "home", "kpi", "metrics", "stats"],
  },
  {
    label: "Tool Lifecycle",
    href: "/admin/tools",
    icon: Sliders,
    group: "Operations",
    keywords: ["tools", "lifecycle", "status", "live", "planned", "beta"],
  },
  {
    label: "Error Monitoring",
    href: "/admin/errors",
    icon: Bug,
    group: "Operations",
    keywords: ["errors", "bugs", "diagnostics", "traces", "correlation"],
  },
  {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: Activity,
    group: "Operations",
    keywords: ["audit", "logs", "history", "changes", "trail"],
  },
  {
    label: "User Quotas",
    href: "/admin/quota",
    icon: Users,
    group: "Users & Revenue",
    keywords: ["users", "quota", "credits", "organizations", "analytics", "billing", "limits"],
  },
  {
    label: "Support & Reviews",
    href: "/admin/support",
    icon: LifeBuoy,
    group: "Users & Revenue",
    keywords: ["support", "tickets", "reviews", "feedback", "messages"],
  },
  {
    label: "Ads Manager",
    href: "/admin/monetization/ads-manager",
    icon: Tv,
    group: "Users & Revenue",
    keywords: ["ads", "adsense", "adsterra", "placements", "monetization", "impressions"],
  },
  {
    label: "Quality Audit",
    href: "/admin/quality-audit",
    icon: ShieldCheck,
    group: "Quality",
    keywords: ["quality", "seo", "compliance", "canonical", "adsense"],
  },
];

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim() || "A";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AdminShell({ operatorName, operatorEmail, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const activeItem = useMemo(() => {
    if (pathname === "/admin") return NAV_ITEMS[0];
    return (
      NAV_ITEMS.find(
        (item) =>
          item.href !== "/admin" &&
          (pathname.startsWith(item.href) ||
            (item.href === "/admin/monetization/ads-manager" && pathname.startsWith("/admin/ads")))
      ) || NAV_ITEMS[0]
    );
  }, [pathname]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    );
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (searchMatches.length > 0) {
      router.push(searchMatches[0].href);
      setSearchQuery("");
      setSearchFocused(false);
      return;
    }
    // Route keyword searches to the matching existing module page
    const lower = q.toLowerCase();
    if (lower.includes("@") || lower.includes("user") || lower.includes("uid")) {
      router.push(`/admin/quota`);
    } else if (lower.includes("ticket") || lower.includes("review")) {
      router.push(`/admin/support`);
    } else if (lower.includes("error") || lower.includes("corr_")) {
      router.push(`/admin/errors`);
    } else {
      router.push(`/admin/tools`);
    }
    setSearchQuery("");
    setSearchFocused(false);
  };

  const groups: NavItem["group"][] = ["Operations", "Users & Revenue", "Quality"];
  const initials = getInitials(operatorName, operatorEmail);

  return (
    <div
      className="min-h-screen flex bg-background text-foreground"
      style={{ fontFamily: "var(--font-admin-sans), var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* Mobile Scrim */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden cursor-pointer"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-border bg-card flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 border-b border-border flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0">
              U
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-sm tracking-tight block leading-none truncate">
                UTool Admin
              </span>
              <span className="text-[10px] text-muted-foreground font-medium block mt-0.5 truncate">
                Operations Center
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 mb-2">
                  {group}
                </p>
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href) ||
                        (item.href === "/admin/monetization/ads-manager" && pathname.startsWith("/admin/ads"));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                        isActive
                          ? "bg-primary/12 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-primary" : ""}`} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer Return Link */}
        <div className="p-3 border-t border-border">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Return to Marketplace</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-card/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Mobile toggle + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <Link
                href="/admin"
                className="text-muted-foreground hover:text-foreground font-semibold hidden sm:inline whitespace-nowrap"
              >
                Admin
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 hidden sm:inline shrink-0" />
              <span className="font-bold text-foreground truncate">{activeItem.label}</span>
            </div>
          </div>

          {/* Center: Module Quick Search */}
          <div className="relative hidden md:block flex-1 max-w-sm">
            <form onSubmit={handleSearchSubmit}>
              <label className="flex items-center gap-2 h-9 px-3 rounded-xl border border-border bg-background/80 focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/10 transition-all">
                <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                  placeholder="Jump to tools, users, tickets…"
                  autoComplete="off"
                  className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </label>
            </form>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-border bg-card shadow-xl overflow-hidden z-50">
                {searchMatches.length === 0 ? (
                  <div className="px-3 py-2.5 text-xs text-muted-foreground">
                    Press Enter to open matching module
                  </div>
                ) : (
                  searchMatches.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => {
                          setSearchQuery("");
                          setSearchFocused(false);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-muted/70 transition-colors"
                      >
                        <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span>{item.label}</span>
                        <span className="ml-auto text-[10px] text-muted-foreground">{item.group}</span>
                      </Link>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Right: Live Operator Pill */}
          <div className="flex items-center gap-2.5 shrink-0 pl-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]" />
            <span className="text-xs text-muted-foreground hidden sm:inline">
              Operator <b className="text-foreground font-bold">{operatorName}</b>
            </span>
            <span
              title={operatorEmail || operatorName}
              className="h-8 w-8 rounded-full bg-primary/15 text-primary border border-primary/25 flex items-center justify-center text-[11px] font-extrabold shrink-0"
            >
              {initials}
            </span>
          </div>
        </header>

        {/* Active Admin View */}
        <main className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
