import { useState, useEffect, useCallback, useRef } from "react";
import { AIEngine, GenerateOptions } from "./engine";
import { getLocalHistory, deleteHistoryItem, toggleFavoriteHistoryItem, syncHistoryWithServer, AIHistoryItem } from "./history";
import { quota } from "@/lib/quota/quota-engine";
import { QuotaStatus } from "@/lib/quota/quota-types";

/**
 * Hook to orchestrate the generation state, loading stages, and cancellations.
 */
export function useAIEngine() {
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<"idle" | "thinking" | "generating" | "completed" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{ creditsUsed: number; executionTime: number; model: string } | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
      setStage("idle");
      setProgress(0);
    }
  }, []);

  const generate = useCallback(async (options: Omit<GenerateOptions, "signal" | "onChunk" | "onProgress">) => {
    cancel(); // Clear previous runs

    setLoading(true);
    setStage("thinking");
    setProgress(5);
    setOutput("");
    setError(null);
    setMetrics(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await AIEngine.generate({
        ...options,
        signal: controller.signal,
        onChunk: (chunk) => {
          setStage("generating");
          setOutput((prev) => prev + chunk);
        },
        onProgress: (p) => {
          setProgress(p);
        }
      });

      setStage("completed");
      setMetrics({
        creditsUsed: result.creditsUsed,
        executionTime: result.executionTime,
        model: result.model
      });
      return result;
    } catch (err: any) {
      if (controller.signal.aborted) {
        setError("Generation cancelled.");
        setStage("idle");
      } else {
        setError(err.message || "An unexpected error occurred.");
        setStage("error");
      }
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [cancel]);

  // Clean up controller on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    loading,
    stage,
    progress,
    output,
    setOutput,
    error,
    metrics,
    generate,
    cancel
  };
}

/**
 * Hook to listen to credit balance updates and quota changes in real-time
 */
export function useAIQuota(toolId?: string) {
  const [quotaStatus, setQuotaStatus] = useState<QuotaStatus | null>(null);
  
  useEffect(() => {
    // Initial fetch
    setQuotaStatus(quota.getStatus());

    // Subscribe to changes
    const unsubscribe = quota.subscribe((newStatus) => {
      setQuotaStatus(newStatus);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const remaining = toolId ? quota.getRemaining(toolId) : "unlimited";
  const isUnlimited = toolId ? quota.isUnlimited(toolId) : false;
  const cost = toolId ? quota.getCost(toolId, quotaStatus || undefined).cost : 1;

  return {
    quotaStatus,
    remaining,
    isUnlimited,
    cost,
    refresh: () => setQuotaStatus(quota.getStatus())
  };
}

/**
 * Hook to manage history items list
 */
export function useAIHistory(toolId?: string) {
  const [historyList, setHistoryList] = useState<AIHistoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    let list = await getLocalHistory();
    if (toolId) {
      list = list.filter(item => item.toolId === toolId);
    }
    setHistoryList(list);
    setLoading(false);
  }, [toolId]);

  useEffect(() => {
    fetchHistory();
    // Sync in background if online
    if (window.navigator.onLine) {
      syncHistoryWithServer().then(() => fetchHistory());
    }
  }, [fetchHistory]);

  const deleteItem = async (id: string) => {
    await deleteHistoryItem(id);
    setHistoryList(prev => prev.filter(item => item.id !== id));
  };

  const toggleFavorite = async (id: string) => {
    await toggleFavoriteHistoryItem(id);
    setHistoryList(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, isFavorite: !item.isFavorite };
      }
      return item;
    }));
  };

  const filteredHistory = historyList.filter(item => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.prompt.toLowerCase().includes(q) ||
      item.output.toLowerCase().includes(q) ||
      item.model.toLowerCase().includes(q)
    );
  });

  return {
    historyList: filteredHistory,
    searchQuery,
    setSearchQuery,
    loading,
    refresh: fetchHistory,
    deleteItem,
    toggleFavorite
  };
}
