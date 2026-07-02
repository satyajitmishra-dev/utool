// src/components/tools/shared/security/SecurityHistory.tsx

import React, { useState, useEffect } from "react";
import { History, Trash2, X, RotateCcw } from "lucide-react";
import { getSecurityHistory, removeSecurityHistoryItem, clearSecurityHistory, SecurityHistoryItem } from "@/lib/security/history";

interface SecurityHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectInput: (input: string) => void;
  triggerRefresh: number;
}

export function SecurityHistory({
  isOpen,
  onClose,
  onSelectInput,
  triggerRefresh
}: SecurityHistoryProps) {
  const [history, setHistory] = useState<SecurityHistoryItem[]>([]);

  useEffect(() => {
    setHistory(getSecurityHistory());
  }, [triggerRefresh, isOpen]);

  if (!isOpen) return null;

  const handleClearAll = () => {
    clearSecurityHistory();
    setHistory([]);
  };

  const handleRemoveItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = removeSecurityHistoryItem(id);
    setHistory(updated);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-sm border-l border-border bg-card shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
      
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-foreground font-bold">
          <History className="h-4.5 w-4.5 text-primary" />
          <span className="text-xs uppercase tracking-wider">Session Recents</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* History Items list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {history.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground">
            No recent calculations.
          </div>
        ) : (
          history.map(item => (
            <div
              key={item.id}
              onClick={() => onSelectInput(item.inputSummary)}
              className="p-3 border border-border/80 rounded-xl bg-muted/20 hover:border-primary/45 transition-all cursor-pointer space-y-2 relative group"
            >
              <div className="flex justify-between items-center text-[10px] text-muted-foreground">
                <span className="font-bold uppercase tracking-wider text-primary">{item.toolSlug.replace(/-/g, " ")}</span>
                <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
              </div>
              <p className="text-xs font-mono font-bold text-foreground truncate">{item.inputSummary}</p>
              <p className="text-[10px] text-muted-foreground truncate">{item.resultSummary}</p>
              
              <button
                onClick={(e) => handleRemoveItem(e, item.id)}
                className="absolute right-2 top-2 p-1 text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all rounded-md hover:bg-muted"
                title="Delete item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer controls */}
      {history.length > 0 && (
        <div className="p-4 border-t border-border flex gap-2">
          <button
            onClick={handleClearAll}
            className="w-full py-2.5 rounded-xl border border-border bg-card text-muted-foreground hover:text-red-500 hover:bg-red-500/5 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear History</span>
          </button>
        </div>
      )}

    </div>
  );
}
