// src/lib/security/favorites.ts

export interface FavoriteSecurityItem {
  id: string;
  toolSlug: string;
  timestamp: number;
  name: string;
  inputData: string;
}

const STORAGE_KEY = "utool_security_favorites_v1";

export function getFavoriteSecurityItems(): FavoriteSecurityItem[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function addFavoriteSecurityItem(toolSlug: string, name: string, inputData: string): FavoriteSecurityItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = getFavoriteSecurityItems();
    const newItem: FavoriteSecurityItem = {
      id: Math.random().toString(36).substring(2, 9),
      toolSlug,
      timestamp: Date.now(),
      name: name.trim() || `Favorite ${new Date().toLocaleDateString()}`,
      inputData
    };
    const updated = [newItem, ...list];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function removeFavoriteSecurityItem(id: string): FavoriteSecurityItem[] {
  if (typeof window === "undefined") return [];
  try {
    const list = getFavoriteSecurityItems();
    const updated = list.filter(item => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function isFavoriteSecurityItem(toolSlug: string, inputData: string): boolean {
  const list = getFavoriteSecurityItems();
  return list.some(item => item.toolSlug === toolSlug && item.inputData === inputData);
}
