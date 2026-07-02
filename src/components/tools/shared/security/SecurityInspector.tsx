// src/components/tools/shared/security/SecurityInspector.tsx

import React from "react";
import { Shield, ShieldAlert, Cpu, EyeOff, Award, HelpCircle } from "lucide-react";
import { PasswordAnalysis } from "@/lib/security/password";
import { DecodedJwt } from "@/lib/security/jwt";

interface SecurityInspectorProps {
  toolSlug: string;
  passwordAnalysis?: PasswordAnalysis | null;
  decodedJwt?: DecodedJwt | null;
  emptyInput: boolean;
}

export function SecurityInspector({
  toolSlug,
  passwordAnalysis,
  decodedJwt,
  emptyInput
}: SecurityInspectorProps) {
  if (emptyInput) {
    return (
      <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-4">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Security Inspector</span>
        <div className="text-center py-6 text-xs text-muted-foreground">
          Enter value on the left to inspect properties.
        </div>
      </div>
    );
  }

  const isPassword = toolSlug === "password-strength" && passwordAnalysis;
  const isJwt = toolSlug === "jwt-parser" && decodedJwt;

  // Render Password Inspector
  if (isPassword) {
    const scoreColorMap = {
      "Very Weak": "bg-red-500 text-red-500",
      "Weak": "bg-orange-500 text-orange-500",
      "Fair": "bg-yellow-500 text-yellow-500",
      "Strong": "bg-indigo-500 text-indigo-500",
      "Very Strong": "bg-emerald-500 text-emerald-500",
      "Excellent": "bg-purple-500 text-purple-500"
    };

    const rating = passwordAnalysis.strength;
    const colorClasses = scoreColorMap[rating] || "bg-border text-muted-foreground";

    return (
      <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-5 select-text">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Security Inspector</span>

        {/* Animated Scorecard */}
        <div className="space-y-2">
          <div className="flex justify-between items-baseline">
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Strength Level</span>
            <span className={`text-xs font-black ${colorClasses.split(" ")[1]}`}>{rating}</span>
          </div>
          <div className="h-2 w-full bg-muted/40 rounded-full overflow-hidden">
            <div
              className={`h-full ${colorClasses.split(" ")[0]} transition-all duration-500`}
              style={{
                width: 
                  rating === "Very Weak" ? "15%" :
                  rating === "Weak" ? "35%" :
                  rating === "Fair" ? "55%" :
                  rating === "Strong" ? "75%" :
                  rating === "Very Strong" ? "90%" : "100%"
              }}
            />
          </div>
        </div>

        {/* Shannon Entropy */}
        <div className="flex justify-between items-center py-2 border-t border-b border-border/40">
          <span className="text-xs text-muted-foreground">Shannon Entropy</span>
          <span className="font-mono text-xs font-bold text-foreground">{passwordAnalysis.entropy} bits</span>
        </div>

        {/* Brute force cracking timeline */}
        <div className="space-y-2">
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Estimated Crack Times</span>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-2.5 rounded-xl border border-border bg-muted/10">
              <span className="text-[9px] text-muted-foreground block">Online (100/s)</span>
              <span className="text-xs font-black text-foreground">{passwordAnalysis.crackTimes.online}</span>
            </div>
            <div className="p-2.5 rounded-xl border border-border bg-muted/10">
              <span className="text-[9px] text-muted-foreground block">Offline (100B/s)</span>
              <span className="text-xs font-black text-foreground">{passwordAnalysis.crackTimes.offline}</span>
            </div>
            <div className="p-2.5 rounded-xl border border-border bg-muted/10 col-span-2">
              <span className="text-[9px] text-muted-foreground block">GPU Cluster Crack Time (10T/s)</span>
              <span className="text-xs font-black text-foreground">{passwordAnalysis.crackTimes.gpu}</span>
            </div>
          </div>
        </div>

        {/* Suggestions & Alerts list */}
        <div className="space-y-2">
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Suggestions</span>
          <ul className="space-y-1.5">
            {passwordAnalysis.suggestions.map((s, idx) => (
              <li key={idx} className="text-[10px] text-muted-foreground leading-relaxed flex items-start gap-1">
                <span className="text-primary mt-0.5">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

      </div>
    );
  }

  // Render JWT Inspector
  if (isJwt) {
    return (
      <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-4 select-text">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Security Inspector</span>

        {/* Claims analysis */}
        <div className="space-y-2.5">
          <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Standard Claims Found</span>
          <div className="space-y-1.5">
            {decodedJwt.payload.iss && (
              <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">Issuer (iss)</span><span className="font-bold">{decodedJwt.payload.iss}</span></div>
            )}
            {decodedJwt.payload.sub && (
              <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">Subject (sub)</span><span className="font-bold">{decodedJwt.payload.sub}</span></div>
            )}
            {decodedJwt.payload.aud && (
              <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">Audience (aud)</span><span className="font-bold">{decodedJwt.payload.aud}</span></div>
            )}
            {decodedJwt.payload.exp && (
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Expires (exp)</span>
                <span className="font-bold font-mono">{new Date(decodedJwt.payload.exp * 1000).toLocaleDateString()}</span>
              </div>
            )}
            {decodedJwt.payload.iat && (
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Issued At (iat)</span>
                <span className="font-bold font-mono">{new Date(decodedJwt.payload.iat * 1000).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </div>

        {/* Expiration warning alerts */}
        {decodedJwt.warnings.length > 0 && (
          <div className="space-y-2 border-t border-border/40 pt-3">
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Analysis Warnings</span>
            <div className="space-y-2">
              {decodedJwt.warnings.map((w, idx) => (
                <div key={idx} className="p-2.5 rounded-xl border border-red-500/20 bg-red-500/5 text-[10px] text-red-600 dark:text-red-400 flex items-start gap-1.5 font-bold leading-relaxed">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    );
  }

  // Render fallback inspector details for hashing and html escaping
  return (
    <div className="border border-border/80 rounded-2xl p-5 bg-card/30 space-y-4">
      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Security Inspector</span>
      
      <div className="flex items-center gap-2 p-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400">
        <Shield className="h-4 w-4 shrink-0" />
        <div className="space-y-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wider block">In-Browser Isolation</span>
          <span className="text-[10px] leading-relaxed">Calculation completed locally inside sandboxed Javascript context.</span>
        </div>
      </div>

      <div className="flex justify-between items-center text-xs py-1.5 border-t border-border/40">
        <span className="text-muted-foreground">Active Algorithm</span>
        <span className="font-bold font-mono text-[10px] uppercase text-primary">
          {toolSlug === "hash-sha512" ? "SHA-512 (Crypto Web API)" :
           toolSlug === "bcrypt-generator" ? "EksBlowfish (Web Worker)" : "HTML5 Unicode Entity mapper"}
        </span>
      </div>

      <div className="flex justify-between items-center text-xs py-1.5 border-t border-border/40">
        <span className="text-muted-foreground">Thread Processing</span>
        <span className="font-bold font-mono text-[10px] text-foreground">
          {toolSlug === "bcrypt-generator" ? "Multi-threaded Worker" : "Single main thread"}
        </span>
      </div>
    </div>
  );
}
