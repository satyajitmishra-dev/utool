// src/components/developer/Options.tsx

import React from "react";
import { Sliders, Plus, Trash } from "lucide-react";
import { OptionSchema } from "@/lib/developer/registry";

interface DeveloperOptionsProps {
  schemas: OptionSchema[];
  options: Record<string, any>;
  onOptionChange: (key: string, value: any) => void;
}

export function DeveloperOptions({ schemas, options, onOptionChange }: DeveloperOptionsProps) {
  if (schemas.length === 0) return null;

  // Render JWT Claim Builder custom UI
  const renderClaimsBuilder = (schema: OptionSchema) => {
    const claims = options[schema.key] || {};

    const handleClaimChange = (field: string, val: any) => {
      onOptionChange(schema.key, { ...claims, [field]: val });
    };

    const addCustomClaim = () => {
      const key = prompt("Enter claim key name (e.g. 'role'):");
      if (key) {
        handleClaimChange(key, "");
      }
    };

    const removeClaim = (field: string) => {
      const copy = { ...claims };
      delete copy[field];
      onOptionChange(schema.key, copy);
    };

    const setQuickExpiration = (hours: number) => {
      const exp = Math.floor(Date.now() / 1000) + hours * 3600;
      handleClaimChange("exp", exp);
    };

    return (
      <div className="space-y-3 p-4 bg-muted/20 border border-border/80 rounded-2xl">
        <div className="flex items-center justify-between border-b border-border/40 pb-2 mb-2">
          <span className="font-bold text-foreground">Claims Builder (JWT Payload)</span>
          <button
            type="button"
            onClick={addCustomClaim}
            className="flex items-center gap-1 text-[10px] bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 font-bold px-2 py-1 rounded-lg transition-all"
          >
            <Plus className="h-3 w-3" />
            Custom Claim
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Standard Claims */}
          <div className="space-y-2">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider block font-bold">Issuer (iss)</label>
            <input
              type="text"
              value={claims.iss || ""}
              placeholder="e.g. utool-auth"
              onChange={(e) => handleClaimChange("iss", e.target.value)}
              className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider block font-bold">Subject (sub)</label>
            <input
              type="text"
              value={claims.sub || ""}
              placeholder="e.g. user_12345"
              onChange={(e) => handleClaimChange("sub", e.target.value)}
              className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider block font-bold">Audience (aud)</label>
            <input
              type="text"
              value={claims.aud || ""}
              placeholder="e.g. developer-api"
              onChange={(e) => handleClaimChange("aud", e.target.value)}
              className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider block font-bold">Expiration Time (exp)</label>
            <div className="flex gap-1.5 items-center">
              <input
                type="number"
                value={claims.exp || ""}
                placeholder="Unix timestamp"
                onChange={(e) => handleClaimChange("exp", e.target.value ? Number(e.target.value) : undefined)}
                className="flex-1 p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
              />
              <button
                type="button"
                onClick={() => setQuickExpiration(1)}
                className="px-2 py-2 border border-border/80 hover:bg-muted/40 text-muted-foreground rounded-xl transition-all text-[10px] font-bold"
              >
                +1h
              </button>
              <button
                type="button"
                onClick={() => setQuickExpiration(24)}
                className="px-2 py-2 border border-border/80 hover:bg-muted/40 text-muted-foreground rounded-xl transition-all text-[10px] font-bold"
              >
                +24h
              </button>
            </div>
          </div>
        </div>

        {/* Custom Claims List */}
        {Object.entries(claims).map(([key, val]) => {
          if (["iss", "sub", "aud", "exp", "iat", "nbf", "jti"].includes(key)) return null;
          return (
            <div key={key} className="flex gap-2 items-center bg-muted/30 border border-border/40 p-2 rounded-xl text-xs font-semibold animate-in slide-in-from-top-1 duration-100">
              <span className="font-mono text-primary min-w-[70px] truncate">{key}</span>
              <input
                type="text"
                value={String(val)}
                placeholder="Claim value"
                onChange={(e) => handleClaimChange(key, e.target.value)}
                className="flex-1 p-1 bg-transparent border-none focus:outline-none text-foreground text-xs"
              />
              <button
                type="button"
                onClick={() => removeClaim(key)}
                className="p-1 text-muted-foreground hover:text-destructive rounded-lg hover:bg-destructive/10 transition-all"
              >
                <Trash className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4 border border-border/60 bg-card/10 rounded-2xl p-4">
      <div className="flex items-center gap-2 border-b border-border/40 pb-2 mb-2 text-xs font-bold text-muted-foreground select-none">
        <Sliders className="h-4 w-4" />
        <span>Tool Configurations</span>
      </div>

      <div className="grid grid-cols-1 gap-4 text-xs font-semibold">
        {schemas.map((schema) => {
          if (schema.type === "claims") {
            return <div key={schema.key}>{renderClaimsBuilder(schema)}</div>;
          }

          return (
            <div key={schema.key} className="flex flex-col gap-2">
              <label htmlFor={`opt-${schema.key}`} className="text-muted-foreground select-none">
                {schema.label}
              </label>

              {schema.type === "select" && (
                <select
                  id={`opt-${schema.key}`}
                  value={options[schema.key] ?? schema.default}
                  onChange={(e) => onOptionChange(schema.key, e.target.value)}
                  className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
                >
                  {schema.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              {schema.type === "boolean" && (
                <div className="flex items-center gap-3">
                  <input
                    id={`opt-${schema.key}`}
                    type="checkbox"
                    checked={!!(options[schema.key] ?? schema.default)}
                    onChange={(e) => onOptionChange(schema.key, e.target.checked)}
                    className="h-4 w-4 rounded border-border/80 text-primary focus:ring-primary/40"
                  />
                  <span className="text-[10px] text-muted-foreground uppercase font-bold">Enabled</span>
                </div>
              )}

              {schema.type === "number" && (
                <input
                  id={`opt-${schema.key}`}
                  type="number"
                  value={options[schema.key] ?? schema.default}
                  min={schema.min}
                  max={schema.max}
                  step={schema.step}
                  onChange={(e) => onOptionChange(schema.key, Number(e.target.value))}
                  className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
                />
              )}

              {schema.type === "text" && (
                <input
                  id={`opt-${schema.key}`}
                  type="text"
                  value={options[schema.key] ?? schema.default}
                  onChange={(e) => onOptionChange(schema.key, e.target.value)}
                  className="w-full p-2 bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-foreground text-xs font-semibold"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
