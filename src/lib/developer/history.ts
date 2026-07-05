// src/lib/developer/history.ts

export interface HistoryItem {
  id: string;
  toolSlug: string;
  timestamp: number;
  input: any;
  output: any;
  timeMs?: number;
  pinned?: boolean;
}

// 1. Undo/Redo Stack
export interface UndoRedoStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function initStack<T>(initial: T): UndoRedoStack<T> {
  return {
    past: [],
    present: initial,
    future: []
  };
}

export function pushState<T>(stack: UndoRedoStack<T>, newState: T): UndoRedoStack<T> {
  if (stack.present === newState) return stack;
  return {
    past: [...stack.past, stack.present],
    present: newState,
    future: []
  };
}

export function undoState<T>(stack: UndoRedoStack<T>): UndoRedoStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  const newPast = stack.past.slice(0, stack.past.length - 1);
  return {
    past: newPast,
    present: previous,
    future: [stack.present, ...stack.future]
  };
}

export function redoState<T>(stack: UndoRedoStack<T>): UndoRedoStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  const newFuture = stack.future.slice(1);
  return {
    past: [...stack.past, stack.present],
    present: next,
    future: newFuture
  };
}

// 2. LocalStorage History Logs
const HISTORY_KEY = "utool_developer_suite_history";

export function getDeveloperHistory(toolSlug?: string): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const list: HistoryItem[] = raw ? JSON.parse(raw) : [];
    if (toolSlug) {
      return list.filter(item => item.toolSlug === toolSlug);
    }
    return list;
  } catch {
    return [];
  }
}

export function addDeveloperHistoryItem(toolSlug: string, input: any, output: any, timeMs?: number): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = getDeveloperHistory();
    const newItem: HistoryItem = {
      id: crypto.randomUUID(),
      toolSlug,
      timestamp: Date.now(),
      input,
      output,
      timeMs,
      pinned: false
    };
    const updated = [newItem, ...list].slice(0, 100); // Limit to 100 logs
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated.filter(item => item.toolSlug === toolSlug);
  } catch {
    return [];
  }
}

export function deleteDeveloperHistoryItem(id: string, toolSlug: string): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = getDeveloperHistory();
    const updated = list.filter(item => item.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated.filter(item => item.toolSlug === toolSlug);
  } catch {
    return [];
  }
}

export function togglePinDeveloperHistoryItem(id: string, toolSlug: string): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = getDeveloperHistory();
    const updated = list.map(item => {
      if (item.id === id) {
        return { ...item, pinned: !item.pinned };
      }
      return item;
    });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated.filter(item => item.toolSlug === toolSlug);
  } catch {
    return [];
  }
}

export function clearDeveloperHistory(toolSlug: string): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = getDeveloperHistory();
    const updated = list.filter(item => item.toolSlug !== toolSlug);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return [];
  } catch {
    return [];
  }
}
