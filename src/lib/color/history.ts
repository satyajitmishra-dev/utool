// src/lib/color/history.ts

import { RGBA, rgbToHex } from "./converters";

export interface ColorHistoryItem {
  id: string;
  hex: string;
  rgba: RGBA;
  timestamp: number;
}

export interface PaletteHistoryItem {
  id: string;
  hexes: string[];
  rgbas: RGBA[];
  timestamp: number;
}

const HISTORY_COLORS_KEY = "utool_color_history_colors";
const HISTORY_PALETTES_KEY = "utool_color_history_palettes";

// --- Recent Colors (Local Storage) ---
export function getRecentColors(): ColorHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_COLORS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Failed to read color history:", err);
    return [];
  }
}

export function addRecentColor(color: RGBA): ColorHistoryItem[] {
  const history = getRecentColors();
  const hex = rgbToHex(color);

  // Avoid duplicate adjacent colors
  if (history.length > 0 && history[0].hex === hex) {
    return history;
  }

  const newItem: ColorHistoryItem = {
    id: `color-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`,
    hex,
    rgba: color,
    timestamp: Date.now(),
  };

  // Keep last 100
  const updated = [newItem, ...history.filter(item => item.hex !== hex)].slice(0, 100);
  try {
    localStorage.setItem(HISTORY_COLORS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to save color history:", err);
  }
  return updated;
}

export function clearRecentColors(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(HISTORY_COLORS_KEY);
}

// --- Recent Palettes (Local Storage) ---
export function getRecentPalettes(): PaletteHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_PALETTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Failed to read palette history:", err);
    return [];
  }
}

export function addRecentPalette(colors: RGBA[]): PaletteHistoryItem[] {
  const history = getRecentPalettes();
  const hexes = colors.map(c => rgbToHex(c));
  const hexStr = hexes.join(",");

  // Avoid duplicate adjacent palettes
  if (history.length > 0 && history[0].hexes.join(",") === hexStr) {
    return history;
  }

  const newItem: PaletteHistoryItem = {
    id: `palette-${Math.random().toString(36).substring(2, 9)}-${Date.now()}`,
    hexes,
    rgbas: colors,
    timestamp: Date.now()
  };

  // Keep last 50 palettes
  const updated = [newItem, ...history.filter(item => item.hexes.join(",") !== hexStr)].slice(0, 50);
  try {
    localStorage.setItem(HISTORY_PALETTES_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to save palette history:", err);
  }
  return updated;
}

export function clearRecentPalettes(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(HISTORY_PALETTES_KEY);
}

// --- Undo / Redo Active State Logic ---
export interface UndoRedoStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function initStack<T>(initialValue: T): UndoRedoStack<T> {
  return {
    past: [],
    present: initialValue,
    future: []
  };
}

export function pushState<T>(stack: UndoRedoStack<T>, nextVal: T): UndoRedoStack<T> {
  // If the value is the same as the present, do nothing
  if (JSON.stringify(stack.present) === JSON.stringify(nextVal)) {
    return stack;
  }
  return {
    past: [...stack.past, stack.present].slice(-100), // cap past stack to 100
    present: nextVal,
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
