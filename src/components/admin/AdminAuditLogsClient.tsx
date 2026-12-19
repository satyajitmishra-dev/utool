// src/components/admin/AdminAuditLogsClient.tsx

"use client";

import React, { useState, useMemo } from "react";
import { Search, ChevronRight, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export interface AuditLogItem {
  id: string;
  correlationId?: string;
  requestId?: string;
  adminUid: string;
  adminEmail: string;
  targetUid?: string;
  targetEmail?: string;
  action: string;
  sourceModule?: string;
  changedFields?: { field: string; before: unknown; after: unknown }[];
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
  status?: string;
}

interface AdminAuditLogsClientProps {
  initialLogs: AuditLogItem[];
  initialTotal?: number;
  initialNextLastId?: string;
}

function safeJson(val: unknown): string {
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

export function AdminAuditLogsClient({
  initialLogs,
  initialTotal,
  initialNextLastId = "",
}: AdminAuditLogsClientProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>(initialLogs);
  const [total, setTotal] = useState<number>(initialTotal ?? initialLogs.length);
  const [nextLastId, setNextLastId] = useState<string>(initialNextLastId);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedAction, setSelectedAction] = useState<string>("ALL");
  const [inspectLog, setInspectLog] = useState<AuditLogItem | null>(null);

  const fetchLogs = async (opts?: { append?: boolean; lastId?: string; actionOverride?: string; searchOverride?: string }) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (opts?.append && opts.lastId) params.set("lastId", opts.lastId);
      const act = opts?.actionOverride ?? selectedAction;
      if (act && act !== "ALL") params.set("action", act);
      const q = opts?.searchOverride ?? search;
      if (q.trim()) params.set("search", q.trim());

      const res = await fetch(`/api/admin/audit-logs?${params}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success) {
        setLogs((prev) => (opts?.append ? [...prev, ...(data.logs || [])] : data.logs || []));
        setTotal(data.total ?? 0);
        setNextLastId(data.nextLastId || "");
      } else {
        throw new Error(data.error || "Failed to load audit logs");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  const actions = useMemo(() => {
    const list = Array.from(new Set(logs.map((l) => l.action).filter(Boolean)));
    return ["ALL", ...list];
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesAction = selectedAction === "ALL" || log.action === selectedAction;
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        log.action.toLowerCase().includes(q) ||
        (log.adminEmail && log.adminEmail.toLowerCase().includes(q)) ||
        (log.targetEmail && log.targetEmail.toLowerCase().includes(q)) ||
        (log.sourceModule && log.sourceModule.toLowerCase().includes(q)) ||
        (log.correlationId && log.correlationId.toLowerCase().includes(q)) ||
        (log.reason && log.reason.toLowerCase().includes(q));

      return matchesAction && matchesSearch;
    });
  }, [logs, selectedAction, search]);

  return (
    <div className="space-y-6">
      {/* Search, Refresh and Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search action, admin, module, target, or reason..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchLogs()}
            disabled={loading}
            className="rounded-xl shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {actions.map((act) => (
            <button
              key={act}
              onClick={() => setSelectedAction(act)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedAction === act
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70"
              }`}
            >
              {act}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="border border-border rounded-2xl bg-card/30 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/30 border-b border-border text-muted-foreground font-semibold">
              <tr>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Administrator</th>
                <th className="py-3 px-4">Target</th>
                <th className="py-3 px-4">Reason / Notes</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    No audit records match the current filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground text-[11px] whitespace-nowrap">
                      {log.sourceModule || "Admin Portal"}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-foreground">
                      {log.adminEmail || log.adminUid}
                    </td>
                    <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                      {log.targetEmail || log.targetUid || "—"}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-muted-foreground">
                      {log.reason || "Administrative update"}
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString()} · {new Date(log.timestamp).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setInspectLog(log)}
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
        <div className="border-t border-border px-4 py-3 flex items-center justify-between text-xs text-muted-foreground bg-muted/10">
          <span>
            Showing <strong className="text-foreground">{filteredLogs.length}</strong> of <strong className="text-foreground">{total}</strong> records
          </span>
          {nextLastId && (
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => fetchLogs({ append: true, lastId: nextLastId })}
              className="rounded-lg h-8"
            >
              Load More
            </Button>
          )}
        </div>
      </div>

      {/* Detail Inspection Modal */}
      {inspectLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-400">
                  {inspectLog.action} · {inspectLog.sourceModule || "Admin"}
                </span>
                <h3 className="text-base font-bold text-foreground">Audit Record Details</h3>
              </div>
              <button
                onClick={() => setInspectLog(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/40 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl border border-border bg-muted/20">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Admin User</span>
                  <span className="text-foreground font-semibold mt-0.5 block">
                    {inspectLog.adminEmail || inspectLog.adminUid}
                  </span>
                </div>
                <div className="p-3 rounded-xl border border-border bg-muted/20">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Target</span>
                  <span className="font-mono text-foreground font-semibold mt-0.5 block">
                    {inspectLog.targetEmail || inspectLog.targetUid || "System / Global"}
                  </span>
                </div>
              </div>

              {inspectLog.reason && (
                <div className="p-3 rounded-xl border border-border bg-card">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">Administrative Reason</span>
                  <span className="text-foreground mt-1 block">{inspectLog.reason}</span>
                </div>
              )}

              {inspectLog.changedFields && inspectLog.changedFields.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                    Modifications (Before vs After)
                  </span>
                  <div className="space-y-2">
                    {inspectLog.changedFields.map((field, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-border bg-muted/30 grid grid-cols-3 gap-2 items-center"
                      >
                        <span className="font-mono text-[11px] font-bold text-foreground truncate">{field.field}</span>
                        <div className="font-mono text-[10px] text-red-400 bg-red-500/10 p-1.5 rounded truncate" title={safeJson(field.before)}>
                          {safeJson(field.before)}
                        </div>
                        <div className="font-mono text-[10px] text-emerald-400 bg-emerald-500/10 p-1.5 rounded truncate" title={safeJson(field.after)}>
                          {safeJson(field.after)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-[10px] text-muted-foreground pt-2">
                <span>IP: {inspectLog.ipAddress || "Internal Server"}</span>
                <span className="text-right">Timestamp: {new Date(inspectLog.timestamp).toLocaleString()}</span>
              </div>
            </div>

            <div className="p-4 border-t border-border flex justify-end bg-muted/10">
              <Button variant="outline" size="sm" onClick={() => setInspectLog(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
