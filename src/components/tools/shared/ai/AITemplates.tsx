"use client";

import React, { useState } from "react";
import { Search, FileSpreadsheet, Layout } from "lucide-react";
import { AI_TEMPLATES, AITemplate } from "@/lib/ai/templates";

interface AITemplatesProps {
  toolId: string;
  onSelect: (inputs: Record<string, any>) => void;
}

export function AITemplates({ toolId, onSelect }: AITemplatesProps) {
  const [search, setSearch] = useState("");
  const templates = AI_TEMPLATES.filter((t) => t.toolId === toolId);

  const filtered = templates.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase())
  );

  if (templates.length === 0) return null;

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-2">
        <Layout className="h-4.5 w-4.5 text-primary" />
        <span className="text-xs font-bold text-foreground">Preset Templates</span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search templates..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-8.5 pr-3 py-2 text-xs border border-border rounded-xl bg-muted/20 focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-[10px] text-muted-foreground text-center py-4">No matching templates.</div>
        ) : (
          filtered.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelect(tpl.inputs)}
              className="w-full p-2.5 text-left border border-border hover:border-primary/20 bg-card hover:bg-primary/5 rounded-xl transition-all duration-150 space-y-1 group"
            >
              <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                {tpl.title}
              </div>
              <p className="text-[10px] text-muted-foreground leading-normal line-clamp-2">
                {tpl.description}
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
