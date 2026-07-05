// src/components/developer/Sidebar.tsx

import React, { useState } from "react";
import Link from "next/link";
import * as Icons from "lucide-react";
import { DEVELOPER_TOOLS_REGISTRY, ToolCategory } from "@/lib/developer/registry";
import { DeveloperSearch } from "./Search";

interface DeveloperSidebarProps {
  activeTool: string;
}

export function DeveloperSidebar({ activeTool }: DeveloperSidebarProps) {
  const [query, setQuery] = useState("");
  const allTools = Object.values(DEVELOPER_TOOLS_REGISTRY);

  // Filter tools
  const filteredTools = allTools.filter(
    (tool) =>
      tool.title.toLowerCase().includes(query.toLowerCase()) ||
      tool.description.toLowerCase().includes(query.toLowerCase())
  );

  // Group by category
  const categories: Record<ToolCategory, typeof allTools> = {
    Converters: [],
    Validators: [],
    Formatters: [],
    Parsers: [],
    Generators: [],
    Network: [],
    Utilities: []
  };

  filteredTools.forEach((tool) => {
    if (categories[tool.category]) {
      categories[tool.category].push(tool);
    }
  });

  // Dynamic Lucide icon mapper
  const renderIcon = (name: string, className: string) => {
    const IconComponent = (Icons as any)[name];
    if (IconComponent) {
      return <IconComponent className={className} />;
    }
    return <Icons.Terminal className={className} />;
  };

  return (
    <div className="w-full lg:w-64 border-r border-border bg-card/10 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-border/80 bg-card/20 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Developer Suite</h3>
        <DeveloperSearch query={query} setQuery={setQuery} />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin">
        {Object.entries(categories).map(([category, tools]) => {
          if (tools.length === 0) return null;
          return (
            <div key={category} className="space-y-2">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-widest px-2">
                {category}
              </h4>
              <ul className="space-y-1">
                {tools.map((tool) => {
                  const isActive = tool.slug === activeTool;
                  const isOfflineOnly = tool.slug !== "dns-lookup" && tool.slug !== "ip-lookup";
                  
                  return (
                    <li key={tool.slug}>
                      <Link
                        href={`/tools/${tool.slug}`}
                        className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl transition-all ${
                          isActive
                            ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          {renderIcon(tool.icon, `h-4 w-4 shrink-0 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`)}
                          <span className="truncate">{tool.title}</span>
                        </div>
                        {isOfflineOnly && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wide border ${
                              isActive
                                ? "border-primary-foreground/30 text-primary-foreground/90 bg-primary-foreground/10"
                                : "border-success/20 text-success bg-success/5"
                            }`}
                          >
                            Local
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
