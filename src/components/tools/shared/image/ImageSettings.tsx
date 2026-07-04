"use client";

import React from "react";
import { Sliders, AlertTriangle, Info, Sparkles, Lock, Palette, Maximize2, ShieldCheck } from "lucide-react";
import { ImageConverterConfig } from "@/lib/image/registry";
import { ImageConversionOptions } from "@/lib/image/converter";
import { QUALITY_PRESETS } from "@/lib/image/compression";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export interface ImageSettingsProps {
  config: ImageConverterConfig;
  options: ImageConversionOptions;
  onChange: (newOptions: ImageConversionOptions) => void;
  disabled?: boolean;
}

export function ImageSettings({ config, options, onChange, disabled = false }: ImageSettingsProps) {
  const schema = config.settingsSchema || {};

  const handleQualityChange = (val: number) => {
    onChange({ ...options, quality: val });
  };

  const handleBgColorChange = (color: string) => {
    onChange({ ...options, backgroundColor: color });
  };

  const handleScaleChange = (scale: number) => {
    onChange({ ...options, resolutionScale: scale, customWidth: undefined, customHeight: undefined });
  };

  const handleCustomDimensionChange = (field: 'customWidth' | 'customHeight', valString: string) => {
    const val = parseInt(valString, 10);
    onChange({
      ...options,
      resolutionScale: 1, // Override scale preset if custom specified
      [field]: isNaN(val) || val <= 0 ? undefined : val,
    });
  };

  const currentQuality = options.quality !== undefined ? options.quality : (schema.defaultQuality || 0.85);
  const currentBg = options.backgroundColor || schema.defaultBgColor || '#FFFFFF';
  const currentScale = options.resolutionScale || schema.defaultScale || 1;
  const removeMetadata = options.removeMetadata !== undefined ? options.removeMetadata : true;

  return (
    <GlassCard className="p-6 md:p-8 space-y-6 bg-card/40 backdrop-blur-xl border border-border/60">
      <div className="flex items-center justify-between pb-4 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/10 text-primary">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-foreground">Conversion Settings</h3>
            <p className="text-xs text-muted-foreground">Configure output quality, background filling, and scaling</p>
          </div>
        </div>
        <Badge variant="outline" className="bg-background/80 text-xs font-semibold px-2.5 py-1">
          {config.title}
        </Badge>
      </div>

      {/* Tool Specific Warnings */}
      {config.warningMessage && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs md:text-sm font-medium">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{config.warningMessage}</span>
        </div>
      )}

      {config.infoMessage && (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-400 text-xs md:text-sm font-medium">
          <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{config.infoMessage}</span>
        </div>
      )}

      {/* Background Color Picker for PNG -> JPG or transparent formats */}
      {(schema.showBackgroundColor || config.outputFormat === 'jpg' || config.outputFormat === 'jpeg') && (
        <div className="space-y-3 pt-2">
          <label className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            Background Color for Transparent Pixels
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant={currentBg === '#FFFFFF' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => handleBgColorChange('#FFFFFF')}
              disabled={disabled}
              className="gap-2 text-xs font-semibold"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-white border border-gray-300" />
              White (Default)
            </Button>
            <Button
              type="button"
              variant={currentBg === '#000000' ? 'primary' : 'outline'}
              size="sm"
              onClick={() => handleBgColorChange('#000000')}
              disabled={disabled}
              className="gap-2 text-xs font-semibold"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-black border border-gray-600" />
              Black
            </Button>
            {schema.showBackgroundColor && config.outputFormat === 'png' && (
              <Button
                type="button"
                variant={currentBg === 'transparent' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => handleBgColorChange('transparent')}
                disabled={disabled}
                className="gap-2 text-xs font-semibold"
              >
                <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-br from-gray-200 to-gray-400 border border-gray-400" />
                Transparent
              </Button>
            )}
            <div className="flex items-center gap-2 pl-2 border-l border-border/60">
              <span className="text-xs text-muted-foreground font-medium">Custom:</span>
              <input
                type="color"
                value={currentBg === 'transparent' ? '#ffffff' : currentBg}
                onChange={(e) => handleBgColorChange(e.target.value)}
                disabled={disabled}
                className="w-8 h-8 rounded-lg cursor-pointer border border-border bg-background p-0.5"
                title="Choose custom hex color"
                aria-label="Custom background color hex picker"
              />
              <span className="text-xs font-mono text-muted-foreground">{currentBg}</span>
            </div>
          </div>
        </div>
      )}

      {/* SVG Resolution Multiplier & Custom Scaling */}
      {schema.showResolutionScale && (
        <div className="space-y-4 pt-2">
          <label className="text-sm font-semibold text-foreground flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Maximize2 className="w-4 h-4 text-primary" />
              Resolution Multiplier
            </span>
            <span className="text-xs font-normal text-muted-foreground">Vectors scale losslessly without blur</span>
          </label>
          <div className="grid grid-cols-4 gap-2.5">
            {[1, 2, 3, 4].map((scale) => (
              <Button
                key={scale}
                type="button"
                variant={currentScale === scale && !options.customWidth && !options.customHeight ? 'primary' : 'outline'}
                onClick={() => handleScaleChange(scale)}
                disabled={disabled}
                className="font-bold text-sm h-11"
              >
                {scale}× {scale === 2 ? '(Recommended)' : ''}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Custom Width (px)</label>
              <input
                type="number"
                min="1"
                max="10000"
                placeholder="Auto"
                value={options.customWidth || ''}
                onChange={(e) => handleCustomDimensionChange('customWidth', e.target.value)}
                disabled={disabled}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background/80 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Custom Height (px)</label>
              <input
                type="number"
                min="1"
                max="10000"
                placeholder="Auto"
                value={options.customHeight || ''}
                onChange={(e) => handleCustomDimensionChange('customHeight', e.target.value)}
                disabled={disabled}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background/80 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>
        </div>
      )}

      {/* Quality Slider & Presets */}
      {schema.showQuality && (
        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Image Quality & Compression
            </label>
            <span className="text-sm font-extrabold text-primary font-mono">
              {Math.round(currentQuality * 100)}%
            </span>
          </div>

          <input
            type="range"
            min="0.1"
            max="1.0"
            step="0.01"
            value={currentQuality}
            onChange={(e) => handleQualityChange(parseFloat(e.target.value))}
            disabled={disabled}
            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
            aria-label="Image quality slider"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {QUALITY_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                type="button"
                variant={Math.abs(currentQuality - preset.quality) < 0.02 ? 'primary' : 'outline'}
                size="sm"
                onClick={() => handleQualityChange(preset.quality)}
                disabled={disabled}
                className="flex flex-col items-start p-3 h-auto text-left justify-center gap-0.5 rounded-xl"
              >
                <span className="text-xs font-bold">{preset.name}</span>
                <span className="text-[10px] text-muted-foreground leading-tight line-clamp-1">
                  {preset.description}
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Privacy Guarantee Option */}
      <div className="pt-4 border-t border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <div className="space-y-0.5">
            <span className="text-xs font-bold text-foreground">Strip EXIF & GPS Metadata</span>
            <p className="text-[11px] text-muted-foreground">Automatically removes camera models, location tags, and creation dates for privacy.</p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={removeMetadata}
          onChange={(e) => onChange({ ...options, removeMetadata: e.target.checked })}
          disabled={disabled}
          className="w-5 h-5 rounded border-border text-primary focus:ring-primary/40 cursor-pointer accent-primary"
          aria-label="Strip EXIF metadata checkbox"
        />
      </div>
    </GlassCard>
  );
}
