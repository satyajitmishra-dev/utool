"use client";

import React, { useState, useEffect } from "react";
import { db, auth } from "@/config/firebase";
import { collection, query, where, orderBy, limit, getDocs, Timestamp } from "firebase/firestore";
import { CheckCircle2, XCircle, Clock, Terminal } from "lucide-react";

export function UsageHistory() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      const user = auth.currentUser;
      const activeId = user ? user.uid : (typeof window !== "undefined" ? localStorage.getItem("utool_anonymous_id") : null);

      if (!activeId) {
        setLoading(false);
        return;
      }

      try {
        const q = query(
          collection(db, "usage_logs"),
          where("userId", "==", activeId),
          orderBy("timestamp", "desc"),
          limit(15)
        );
        const querySnap = await getDocs(q);
        const records: any[] = [];
        querySnap.forEach((doc) => {
          const data = doc.data();
          records.push({
            id: doc.id,
            ...data,
            timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(data.timestamp),
          });
        });
        setLogs(records);
      } catch (err) {
        console.warn("[Usage History] Failed to load logs from Firestore:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-12 w-full animate-pulse rounded-xl bg-neutral-800" />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-8 text-neutral-500 border border-dashed border-neutral-800 rounded-2xl bg-neutral-950/20">
        <Terminal className="h-6 w-6 mx-auto text-neutral-600 mb-2" />
        <p className="text-xs font-semibold">No recent tool transactions logged.</p>
      </div>
    );
  }

  return (
    <div className="border border-neutral-800 bg-neutral-950/20 rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-neutral-800 bg-neutral-950/60 text-neutral-400 font-bold uppercase tracking-wider">
              <th className="p-4">Tool</th>
              <th className="p-4">Date</th>
              <th className="p-4">Execution</th>
              <th className="p-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-900">
            {logs.map((log) => {
              const toolLabel = log.toolSlug
                .replace(/-/g, " ")
                .replace(/\b\w/g, (c: string) => c.toUpperCase());
              const dateStr = log.timestamp.toLocaleString();
              const isSuccess = log.status === "success";

              return (
                <tr key={log.id} className="hover:bg-neutral-900/30 transition-colors">
                  <td className="p-4 font-bold text-white flex items-center gap-2">
                    <div className={`h-2 w-2 rounded-full ${isSuccess ? "bg-emerald-500" : "bg-red-500"}`} />
                    <span>{toolLabel}</span>
                  </td>
                  <td className="p-4 text-neutral-400 font-mono">{dateStr}</td>
                  <td className="p-4 text-neutral-400 font-mono">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-neutral-600" />
                      {log.executionTime} ms
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                      isSuccess 
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                        : "border-red-500/20 bg-red-500/10 text-red-400"
                    }`}>
                      {isSuccess ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Success
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" />
                          Failed
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
