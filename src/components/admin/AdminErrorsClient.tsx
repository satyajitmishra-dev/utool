// src/components/admin/AdminErrorsClient.tsx

"use client";

import React, { useState, useMemo } from "react";
import { Search, Copy, Check, ChevronRight, X, Layers, RefreshCw } from "lucide-react";
import { ApplicationErrorRecord } from "@/lib/observability/types";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface AdminErrorsClientProps {
  initialGrouped: {
    code: string;
    count: number;
    recentMessage: string;
    lastSeen: string;
  }[];
  initialErrors: ApplicationErrorRecord[];
}

export function AdminErrorsClient({ initialGrouped, initialErrors }: AdminErrorsClientProps) {
  const [grouped, setGrouped] = useState(initialGrouped);
  const [errors, setErrors] = useState<ApplicationErrorRecord[]>(initialErrors);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [inspectError, setInspectError] = useState<ApplicationErrorRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/errors", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success) {
        setGrouped(data.groupedErrors || []);
        setErrors(data.recentErrors || []);
        toast.success("Error telemetry refreshed.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to refresh errors");
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateStatus = async (errorId: string, nextStatus: "open" | "investigating" | "resolved") => {
    setUpdatingStatus(true);
    try {
      const res = await fetch("/api/admin/errors", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: errorId, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      setErrors((prev) => prev.map((e) => (e.id === errorId ? { ...e, status: nextStatus } : e)));
      setInspectError((prev) => (prev && prev.id === errorId ? { ...prev, status: nextStatus } : prev));
      toast.success(`Error marked as ${nextStatus}.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update error status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const categories = useMemo(() => {
    const list = Array.from(new Set(grouped.map((g) => g.code)));
    return ["ALL", ...list];
  }, [grouped]);

  const filteredErrors = useMemo(() => {
    return errors.filter((err) => {
      const matchesCategory = selectedCategory === "ALL" || err.code === selectedCategory;
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        err.correlationId.toLowerCase().includes(q) ||
        err.message.toLowerCase().includes(q) ||
        (err.toolId && err.toolId.toLowerCase().includes(q)) ||
        (err.route && err.route.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [errors, selectedCategory, search]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Correlation ID copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Grouped Error Categories Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-primary" />
            Frequency by Error Classification
          </h3>
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing} className="rounded-xl h-8">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {grouped.length === 0 ? (
            <div className="col-span-full py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No recent application errors recorded.
            </div>
          ) : (
            grouped.map((grp) => (
              <div
                key={grp.code}
                onClick={() => setSelectedCategory(selectedCategory === grp.code ? "ALL" : grp.code)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  selectedCategory === grp.code
                    ? "border-primary bg-primary/10 shadow-sm"
                    : "border-border bg-card/40 hover:bg-card/70 hover:border-border/80"
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-mono text-xs font-bold text-foreground">{grp.code}</span>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-red-500/10 text-red-400">
                    {grp.count} {grp.count === 1 ? "event" : "events"}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-1 mt-1">{grp.recentMessage}</p>
                <span className="text-[9px] text-muted-foreground/60 block mt-2">
                  Last seen: {new Date(grp.lastSeen).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Filter & Correlation ID Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by correlation ID, route, tool, or message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Errors Table */}
      <div className="border border-border rounded-2xl bg-card/30 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/30 border-b border-border text-muted-foreground font-semibold">
              <tr>
                <th className="py-3 px-4">Error Category</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Correlation ID</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Tool / Route</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredErrors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    No application errors match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredErrors.map((err) => (
                  <tr key={err.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-md bg-red-500/10 text-red-400 border border-red-500/20">
                        {err.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                          err.status === "resolved"
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                            : err.status === "investigating"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                        }`}
                      >
                        {err.status || "open"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-foreground">{err.correlationId}</span>
                        <button
                          onClick={() => handleCopy(err.correlationId, err.id)}
                          className="text-muted-foreground hover:text-foreground transition cursor-pointer"
                          title="Copy Correlation ID"
                        >
                          {copiedId === err.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-muted-foreground font-medium">{err.message}</td>
                    <td className="py-3.5 px-4 text-muted-foreground">
                      {err.toolId ? (
                        <span className="font-mono text-[11px] text-purple-400">{err.toolId}</span>
                      ) : err.route ? (
                        <span className="font-mono text-[11px] text-blue-400">{err.route}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(err.timestamp).toLocaleTimeString()} · {new Date(err.timestamp).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setInspectError(err)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary/80 transition cursor-pointer"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Error Inspection Modal */}
      {inspectError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-red-400">
                  {inspectError.code}
                </span>
                <h3 className="text-base font-bold text-foreground">Diagnostic Error Details</h3>
              </div>
              <button
                onClick={() => setInspectError(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/40 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl border border-border bg-muted/20">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold block">
                    Correlation ID
                  </span>
                  <span className="font-mono text-foreground font-semibold mt-0.5 block select-all">
                    {inspectError.correlationId}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-muted/20">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold block">
                    Timestamp
                  </span>
                  <span className="text-foreground font-semibold mt-0.5 block">
                    {new Date(inspectError.timestamp).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Internal Error Message
                </label>
                <div className="p-3 rounded-xl border border-border bg-muted/40 font-mono text-xs text-red-400 whitespace-pre-wrap select-all">
                  {inspectError.message}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Safe User-Facing Message
                </label>
                <div className="p-3 rounded-xl border border-border bg-card text-xs text-muted-foreground">
                  {inspectError.safeUserMessage}
                </div>
              </div>

              {inspectError.stackTrace && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    Diagnostic Stack Trace
                  </label>
                  <pre className="p-3 rounded-xl border border-border bg-muted/60 font-mono text-[10px] text-muted-foreground overflow-x-auto max-h-48 whitespace-pre-wrap select-all leading-relaxed">
                    {inspectError.stackTrace}
                  </pre>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
                <span className="text-[10px] font-bold uppercase text-muted-foreground mr-1">Set Status:</span>
                {(["open", "investigating", "resolved"] as const).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={inspectError.status === st ? "primary" : "outline"}
                    disabled={updatingStatus}
                    onClick={() => handleUpdateStatus(inspectError.id, st)}
                    className="capitalize text-xs h-8 rounded-lg"
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-border flex justify-end gap-2 bg-muted/10">
              <Button variant="outline" size="sm" onClick={() => setInspectError(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
