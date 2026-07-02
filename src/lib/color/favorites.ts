// src/lib/color/favorites.ts

import { RGBA, rgbToHex } from "./converters";

export interface FavoriteColor {
  id: string;
  hex: string;
  rgba: RGBA;
  timestamp: number;
}

export interface FavoritePalette {
  id: string;
  name: string;
  hexes: string[];
  rgbas: RGBA[];
  timestamp: number;
}

export interface GradientStop {
  color: RGBA;
  position: number; // 0 to 100
}

export interface FavoriteGradient {
  id: string;
  name: string;
  type: "linear" | "radial" | "conic";
  angle: number; // in degrees
  stops: GradientStop[];
  timestamp: number;
}

const FAV_COLORS_KEY = "utool_color_fav_colors";
const FAV_PALETTES_KEY = "utool_color_fav_palettes";
const FAV_GRADIENTS_KEY = "utool_color_fav_gradients";

// Helper to load/save JSON safely
function getFavItems<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error(`Failed to read favorites key ${key}:`, err);
    return [];
  }
}

function saveFavItems<T>(key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.error(`Failed to write favorites key ${key}:`, err);
  }
}

// --- Colors ---
export function getFavoriteColors(): FavoriteColor[] {
  return getFavItems<FavoriteColor>(FAV_COLORS_KEY);
}

export function addFavoriteColor(color: RGBA): FavoriteColor[] {
  const items = getFavoriteColors();
  const hex = rgbToHex(color);
  if (items.some(item => item.hex === hex)) return items;

  const newItem: FavoriteColor = {
    id: `fav-c-${Math.random().toString(36).substring(2, 9)}`,
    hex,
    rgba: color,
    timestamp: Date.now()
  };
  const updated = [newItem, ...items];
  saveFavItems(FAV_COLORS_KEY, updated);
  return updated;
}

export function removeFavoriteColor(hex: string): FavoriteColor[] {
  const items = getFavoriteColors();
  const updated = items.filter(item => item.hex.toUpperCase() !== hex.toUpperCase());
  saveFavItems(FAV_COLORS_KEY, updated);
  return updated;
}

export function isFavoriteColor(hex: string): boolean {
  return getFavoriteColors().some(item => item.hex.toUpperCase() === hex.toUpperCase());
}

// --- Palettes ---
export function getFavoritePalettes(): FavoritePalette[] {
  return getFavItems<FavoritePalette>(FAV_PALETTES_KEY);
}

export function addFavoritePalette(colors: RGBA[], name?: string): FavoritePalette[] {
  const items = getFavoritePalettes();
  const hexes = colors.map(c => rgbToHex(c));
  const hexStr = hexes.join(",");
  if (items.some(item => item.hexes.join(",") === hexStr)) return items;

  const newItem: FavoritePalette = {
    id: `fav-p-${Math.random().toString(36).substring(2, 9)}`,
    name: name || `Palette #${items.length + 1}`,
    hexes,
    rgbas: colors,
    timestamp: Date.now()
  };
  const updated = [newItem, ...items];
  saveFavItems(FAV_PALETTES_KEY, updated);
  return updated;
}

export function removeFavoritePalette(id: string): FavoritePalette[] {
  const items = getFavoritePalettes();
  const updated = items.filter(item => item.id !== id);
  saveFavItems(FAV_PALETTES_KEY, updated);
  return updated;
}

// --- Gradients ---
export function getFavoriteGradients(): FavoriteGradient[] {
  return getFavItems<FavoriteGradient>(FAV_GRADIENTS_KEY);
}

export function addFavoriteGradient(type: "linear" | "radial" | "conic", angle: number, stops: GradientStop[], name?: string): FavoriteGradient[] {
  const items = getFavoriteGradients();
  const newItem: FavoriteGradient = {
    id: `fav-g-${Math.random().toString(36).substring(2, 9)}`,
    name: name || `Gradient #${items.length + 1}`,
    type,
    angle,
    stops,
    timestamp: Date.now()
  };
  const updated = [newItem, ...items];
  saveFavItems(FAV_GRADIENTS_KEY, updated);
  return updated;
}

export function removeFavoriteGradient(id: string): FavoriteGradient[] {
  const items = getFavoriteGradients();
  const updated = items.filter(item => item.id !== id);
  saveFavItems(FAV_GRADIENTS_KEY, updated);
  return updated;
}
