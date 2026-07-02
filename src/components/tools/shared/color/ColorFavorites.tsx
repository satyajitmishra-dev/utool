// src/components/tools/shared/color/ColorFavorites.tsx

import React, { useState, useEffect } from "react";
import { Heart, Trash2 } from "lucide-react";
import { getFavoriteColors, getFavoritePalettes, getFavoriteGradients, removeFavoriteColor, removeFavoritePalette, removeFavoriteGradient, FavoriteColor, FavoritePalette, FavoriteGradient } from "@/lib/color/favorites";
import { rgbToHex } from "@/lib/color/converters";

interface ColorFavoritesProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectColor: (color: any) => void;
  onSelectPalette: (colors: any[]) => void;
  onSelectGradient: (gradient: any) => void;
  triggerRefresh: number;
}

export function ColorFavorites({
  isOpen,
  onClose,
  onSelectColor,
  onSelectPalette,
  onSelectGradient,
  triggerRefresh
}: ColorFavoritesProps) {
  const [favColors, setFavColors] = useState<FavoriteColor[]>([]);
  const [favPalettes, setFavPalettes] = useState<FavoritePalette[]>([]);
  const [favGradients, setFavGradients] = useState<FavoriteGradient[]>([]);
  const [activeTab, setActiveTab] = useState<"colors" | "palettes" | "gradients">("colors");

  useEffect(() => {
    if (isOpen) {
      setFavColors(getFavoriteColors());
      setFavPalettes(getFavoritePalettes());
      setFavGradients(getFavoriteGradients());
    }
  }, [isOpen, triggerRefresh]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-80 bg-card border-l border-border shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-500 fill-red-500" />
          <span className="font-bold text-foreground">Favorites</span>
        </div>
        <button
          onClick={onClose}
          className="text-xs text-muted-foreground hover:text-foreground font-semibold"
        >
          Close
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border bg-muted/30">
        {(["colors", "palettes", "gradients"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-xs font-bold border-b-2 capitalize transition-all ${
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === "colors" && (
          favColors.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">No favorited colors.</div>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {favColors.map((item) => (
                <div key={item.id} className="relative aspect-square group">
                  <button
                    onClick={() => onSelectColor(item.rgba)}
                    title={item.hex}
                    className="w-full h-full rounded-xl border border-border/80 shadow-xs relative overflow-hidden group hover:scale-105 transition-all"
                    style={{ backgroundColor: item.hex }}
                  />
                  <button
                    onClick={() => {
                      const updated = removeFavoriteColor(item.hex);
                      setFavColors(updated);
                    }}
                    className="absolute -top-1 -right-1 hidden group-hover:flex h-5 w-5 bg-red-500 text-white rounded-full items-center justify-center shadow-md hover:bg-red-600 transition-all text-[10px]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === "palettes" && (
          favPalettes.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">No favorited palettes.</div>
          ) : (
            <div className="space-y-3">
              {favPalettes.map((item) => (
                <div
                  key={item.id}
                  className="p-3 border border-border/80 rounded-xl bg-muted/20 space-y-2 relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground truncate max-w-[180px]">{item.name}</span>
                    <button
                      onClick={() => {
                        const updated = removeFavoritePalette(item.id);
                        setFavPalettes(updated);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-600 transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex h-8 rounded-lg overflow-hidden border border-border/50">
                    {item.rgbas.map((rgba, idx) => (
                      <button
                        key={idx}
                        onClick={() => onSelectColor(rgba)}
                        className="flex-1 hover:scale-105 transition-all"
                        style={{ backgroundColor: item.hexes[idx] }}
                        title={item.hexes[idx]}
                      />
                    ))}
                  </div>
                  <div className="flex justify-end text-[10px] px-0.5">
                    <button
                      onClick={() => onSelectPalette(item.rgbas)}
                      className="text-primary font-bold hover:underline"
                    >
                      Use Palette
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === "gradients" && (
          favGradients.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">No favorited gradients.</div>
          ) : (
            <div className="space-y-3">
              {favGradients.map((item) => {
                const gradientCss = `${item.type}-gradient(${
                  item.type === "linear" ? `${item.angle}deg, ` : ""
                }${item.stops.map(s => `${rgbToHex(s.color)} ${s.position}%`).join(", ")})`;

                return (
                  <div
                    key={item.id}
                    className="p-3 border border-border/80 rounded-xl bg-muted/20 space-y-2 relative group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground truncate max-w-[180px]">{item.name}</span>
                      <button
                        onClick={() => {
                          const updated = removeFavoriteGradient(item.id);
                          setFavGradients(updated);
                        }}
                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-600 transition-all"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      onClick={() => onSelectGradient(item)}
                      className="w-full h-12 rounded-lg border border-border/50 shadow-inner relative overflow-hidden"
                      style={{ background: gradientCss }}
                    />
                    <div className="flex justify-end text-[10px]">
                      <button
                        onClick={() => onSelectGradient(item)}
                        className="text-primary font-bold hover:underline"
                      >
                        Apply Gradient
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}
