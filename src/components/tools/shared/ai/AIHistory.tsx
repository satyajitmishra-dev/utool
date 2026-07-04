"use client";

import React from "react";
import { History, Search, Star, Trash2, Calendar, Clock, RefreshCw } from "lucide-react";
import { useAIHistory } from "@/lib/ai/hooks";
import { AIHistoryItem } from "@/lib/ai/history";

interface AIHistoryProps {
  toolId: string;
  onRestore: (item: AIHistoryItem) => void;
}

export function AIHistory({ toolId, onRestore }: AIHistoryProps) {
  const {
    historyList,
    searchQuery,
    setSearchQuery,
    deleteItem,
    toggleFavorite
  } = useAIHistory(toolId);

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <History className="h-4.5 w-4.5 text-primary" />
        <span className="text-xs font-bold text-foreground">Generation History</span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search history..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-8.5 pr-3 py-2 text-xs border border-border bg-muted/20 rounded-xl focus:outline-none focus:border-primary"
        />
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {historyList.length === 0 ? (
          <div className="text-[10px] text-muted-foreground text-center py-8">
            No previous records found.
          </div>
        ) : (
          historyList.map((item) => (
            <div
              key={item.id}
              onClick={() => onRestore(item)}
              className="p-3 border border-border hover:border-primary/20 bg-card hover:bg-primary/5 rounded-xl transition-all duration-150 cursor-pointer space-y-2 group relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-semibold uppercase tracking-wider">
                  {item.model}
                </span>
                
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(item.id);
                    }}
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-warning"
                  >
                    <Star className={`h-3 w-3 ${item.isFavorite ? "fill-warning text-warning" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteItem(item.id);
                    }}
                    className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-error"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="text-xs font-bold text-foreground line-clamp-1 leading-normal">
                {item.prompt}
              </div>

              <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
                {item.output}
              </p>

              <div className="flex items-center justify-between pt-1 text-[9px] text-muted-foreground border-t border-border/50">
                <div className="flex items-center gap-1">
                  <Calendar className="h-2.5 w-2.5" />
                  <span>{formatDate(item.timestamp)}</span>
                </div>
                <div className="flex items-center gap-1 font-semibold text-foreground">
                  <span>{item.creditsUsed} credits</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
