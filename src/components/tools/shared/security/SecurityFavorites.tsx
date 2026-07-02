// src/components/tools/shared/security/SecurityFavorites.tsx

import React, { useState, useEffect } from "react";
import { Heart, Trash2, X } from "lucide-react";
import { getFavoriteSecurityItems, removeFavoriteSecurityItem, FavoriteSecurityItem } from "@/lib/security/favorites";

interface SecurityFavoritesProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectInput: (input: string) => void;
  triggerRefresh: number;
}

export function SecurityFavorites({
  isOpen,
  onClose,
  onSelectInput,
  triggerRefresh
}: SecurityFavoritesProps) {
  const [favorites, setFavorites] = useState<FavoriteSecurityItem[]>([]);

  useEffect(() => {
    setFavorites(getFavoriteSecurityItems());
  }, [triggerRefresh, isOpen]);

  if (!isOpen) return null;

  const handleRemove = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = removeFavoriteSecurityItem(id);
    setFavorites(updated);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-full max-w-sm border-l border-border bg-card shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
      
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-foreground font-bold">
          <Heart className="h-4.5 w-4.5 text-primary fill-primary/10" />
          <span className="text-xs uppercase tracking-wider">Favorites list</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Favorites list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {favorites.length === 0 ? (
          <div className="text-center py-12 text-xs text-muted-foreground">
            No favorited inputs yet.
          </div>
        ) : (
          favorites.map(item => (
            <div
              key={item.id}
              onClick={() => onSelectInput(item.inputData)}
              className="p-3 border border-border/80 rounded-xl bg-muted/20 hover:border-primary/45 transition-all cursor-pointer space-y-2 relative group"
            >
              <div className="flex justify-between items-center text-[10px] text-muted-foreground">
                <span className="font-bold uppercase tracking-wider text-primary">{item.toolSlug.replace(/-/g, " ")}</span>
                <span>{new Date(item.timestamp).toLocaleDateString()}</span>
              </div>
              <h5 className="text-xs font-bold text-foreground truncate">{item.name}</h5>
              <p className="text-[10px] font-mono text-muted-foreground truncate">{item.inputData}</p>
              
              <button
                onClick={(e) => handleRemove(e, item.id)}
                className="absolute right-2 top-2 p-1 text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all rounded-md hover:bg-muted"
                title="Remove favorite"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
