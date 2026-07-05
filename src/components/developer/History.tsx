// src/components/developer/History.tsx

import React, { useState } from "react";
import { X, Search, Pin, Trash, RotateCcw, Clipboard, Eye } from "lucide-react";
import { HistoryItem, deleteDeveloperHistoryItem, togglePinDeveloperHistoryItem, clearDeveloperHistory } from "@/lib/developer/history";
import { formatDistanceToNow } from "date-fns";

interface DeveloperHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  toolSlug: string;
  history: HistoryItem[];
  setHistory: (history: HistoryItem[]) => void;
  onRestore: (item: HistoryItem) => void;
}

export function DeveloperHistory({ isOpen, onClose, toolSlug, history, setHistory, onRestore }: DeveloperHistoryProps) {
  const [search, setSearch] = useState("");

  if (!isOpen) return null;

  const filteredHistory = history.filter(
    (item) =>
      (typeof item.input === "string" && item.input.toLowerCase().includes(search.toLowerCase())) ||
      (typeof item.output === "string" && item.output.toLowerCase().includes(search.toLowerCase()))
  );

  const handlePin = (id: string) => {
    const updated = togglePinDeveloperHistoryItem(id, toolSlug);
    setHistory(updated);
  };

  const handleDelete = (id: string) => {
    const updated = deleteDeveloperHistoryItem(id, toolSlug);
    setHistory(updated);
  };

  const handleClear = () => {
    if (confirm("Are you sure you want to clear the entire log history for this tool?")) {
      const updated = clearDeveloperHistory(toolSlug);
      setHistory(updated);
    }
  };

  const truncate = (val: any) => {
    const str = typeof val === "string" ? val : JSON.stringify(val);
    if (str.length > 60) return str.substring(0, 57) + "...";
    return str;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm transition-all duration-200">
      <div className="relative w-full max-w-lg border border-border bg-card rounded-2xl p-6 shadow-xl animate-in fade-in-50 zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 pb-4 mb-4 shrink-0">
          <h3 className="text-sm font-bold text-foreground">Tool Run History</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg border border-border/60 hover:bg-muted/40 text-muted-foreground transition-all"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Actions */}
        <div className="flex gap-2 mb-4 shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search history logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground"
            />
          </div>
          {history.length > 0 && (
            <button
              onClick={handleClear}
              className="px-3 py-1.5 border border-border/80 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/20 text-muted-foreground rounded-xl transition-all text-xs font-bold"
            >
              Clear Logs
            </button>
          )}
        </div>

        {/* History Logs List */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-xs font-semibold">
              No matching execution logs found in local storage.
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item.id}
                className={`border p-3 rounded-xl flex flex-col gap-2 transition-all ${
                  item.pinned 
                    ? "bg-amber-400/5 border-amber-400/25" 
                    : "bg-muted/20 border-border/60 hover:bg-muted/30"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-muted-foreground">
                    {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handlePin(item.id)}
                      title={item.pinned ? "Unpin history item" : "Pin history item"}
                      className={`p-1 rounded hover:bg-muted transition-all ${item.pinned ? "text-amber-500" : "text-muted-foreground"}`}
                    >
                      <Pin className="h-3.5 w-3.5" style={{ fill: item.pinned ? "currentColor" : "none" }} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      title="Delete log"
                      className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all"
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-semibold">
                  <div>
                    <span className="text-muted-foreground text-[9px] uppercase tracking-wider block">Input Payload</span>
                    <code className="text-foreground font-mono bg-muted/40 px-1.5 py-0.5 rounded truncate block">
                      {truncate(item.input)}
                    </code>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[9px] uppercase tracking-wider block">Result Output</span>
                    <code className="text-foreground font-mono bg-muted/40 px-1.5 py-0.5 rounded truncate block">
                      {truncate(item.output)}
                    </code>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-border/40 mt-1">
                  {item.timeMs !== undefined && (
                    <span className="text-[10px] font-semibold text-muted-foreground mr-auto">
                      Latency: {item.timeMs}ms
                    </span>
                  )}
                  <button
                    onClick={() => {
                      onRestore(item);
                      onClose();
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 text-[10px] bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/95 transition-all"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore Log
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
