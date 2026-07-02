// src/lib/security/history.ts

export interface SecurityHistoryItem {
  id: string;
  toolSlug: string;
  timestamp: number;
  inputSummary: string;
  resultSummary: string;
}

export interface UndoRedoStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function initStack<T>(initialState: T): UndoRedoStack<T> {
  return {
    past: [],
    present: initialState,
    future: []
  };
}

export function pushState<T>(stack: UndoRedoStack<T>, newState: T): UndoRedoStack<T> {
  // Simple equality check
  if (JSON.stringify(stack.present) === JSON.stringify(newState)) return stack;
  return {
    past: [...stack.past.slice(-49), stack.present], // Keep max 50 past states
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

// LocalStorage history helpers
const STORAGE_KEY = "utool_security_history_v1";

export function getSecurityHistory(): SecurityHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addSecurityHistoryItem(toolSlug: string, inputSummary: string, resultSummary: string): SecurityHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const history = getSecurityHistory();
    const newItem: SecurityHistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      toolSlug,
      timestamp: Date.now(),
      inputSummary: inputSummary.substring(0, 100),
      resultSummary: resultSummary.substring(0, 150)
    };
    
    // Unshift and slice to max 100 items
    const updated = [newItem, ...history].slice(0, 100);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function removeSecurityHistoryItem(id: string): SecurityHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const history = getSecurityHistory();
    const updated = history.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function clearSecurityHistory(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}
