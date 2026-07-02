// src/components/tools/shared/security/SecurityResult.tsx

import React, { useState } from "react";
import { Copy, Check, FileJson, Key, ShieldCheck, ShieldAlert } from "lucide-react";
import { copyToClipboard } from "@/lib/security/clipboard";

interface SecurityResultProps {
  toolSlug: string;
  result: string;
  decodedJwt?: {
    header: any;
    payload: any;
    signature: string;
  } | null;
  jwtVerified?: { verified: boolean; message: string } | null;
  onVerifySignature?: (secretOrPublicKey: string) => void;
  calcTimeMs?: number;
}

// Custom Premium JSON Syntax Highlighter
function syntaxHighlight(json: any): React.ReactNode[] {
  if (typeof json !== "string") {
    json = JSON.stringify(json, null, 2);
  }
  
  const lines = json.split("\n");
  return lines.map((line: string, idx: number) => {
    let highlightedLine = line;
    
    // Quick regex mapping for JSON tokens
    const keyMatch = line.match(/^(\s*)"([^"]+)"(\s*:)/);
    const valueStrMatch = line.match(/:\s*"([^"]+)"(,)?$/);
    const valueNumMatch = line.match(/:\s*([0-9\.\-e]+)(,)?$/);
    const valueBoolMatch = line.match(/:\s*(true|false|null)(,)?$/);

    if (keyMatch) {
      const indent = keyMatch[1];
      const key = keyMatch[2];
      const colon = keyMatch[3];
      return (
        <div key={idx} className="font-mono text-xs leading-relaxed">
          <span className="text-muted-foreground">{indent}</span>
          <span className="text-indigo-400 font-bold">"{key}"</span>
          <span className="text-foreground">{colon}</span>
          {line.substring(keyMatch[0].length)}
        </div>
      );
    }

    if (valueStrMatch) {
      const before = line.substring(0, line.indexOf(valueStrMatch[0]) + 2);
      const strVal = valueStrMatch[1];
      const comma = valueStrMatch[2] || "";
      return (
        <div key={idx} className="font-mono text-xs leading-relaxed">
          <span className="text-foreground">{before}</span>
          <span className="text-emerald-400">"{strVal}"</span>
          <span className="text-foreground">{comma}</span>
        </div>
      );
    }

    if (valueNumMatch) {
      const before = line.substring(0, line.indexOf(valueNumMatch[0]) + 2);
      const numVal = valueNumMatch[1];
      const comma = valueNumMatch[2] || "";
      return (
        <div key={idx} className="font-mono text-xs leading-relaxed">
          <span className="text-foreground">{before}</span>
          <span className="text-amber-400 font-semibold">{numVal}</span>
          <span className="text-foreground">{comma}</span>
        </div>
      );
    }

    if (valueBoolMatch) {
      const before = line.substring(0, line.indexOf(valueBoolMatch[0]) + 2);
      const boolVal = valueBoolMatch[1];
      const comma = valueBoolMatch[2] || "";
      return (
        <div key={idx} className="font-mono text-xs leading-relaxed">
          <span className="text-foreground">{before}</span>
          <span className="text-purple-400 font-semibold">{boolVal}</span>
          <span className="text-foreground">{comma}</span>
        </div>
      );
    }

    return (
      <div key={idx} className="font-mono text-xs leading-relaxed text-muted-foreground">
        {line}
      </div>
    );
  });
}

export function SecurityResult({
  toolSlug,
  result,
  decodedJwt,
  jwtVerified,
  onVerifySignature,
  calcTimeMs
}: SecurityResultProps) {
  const [copied, setCopied] = useState(false);
  const [verifyKey, setVerifyKey] = useState("");
  const [hashCompareVal, setHashCompareVal] = useState("");

  const handleCopy = async () => {
    const success = await copyToClipboard(result, "Result");
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isJwt = toolSlug === "jwt-parser" && decodedJwt;
  const isHash = toolSlug === "hash-sha512";

  // Check matching checksums
  const hashMatches = isHash && hashCompareVal && result.toLowerCase().trim() === hashCompareVal.toLowerCase().trim();

  return (
    <div className="space-y-4">
      
      {/* Label Row */}
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Operational Outputs</span>
        {calcTimeMs !== undefined && (
          <span className="text-[10px] text-muted-foreground font-mono">Calculated in {calcTimeMs.toFixed(1)}ms</span>
        )}
      </div>

      {isJwt ? (
        <div className="space-y-5">
          
          {/* JWT Header Block */}
          <div className="border border-border/80 rounded-2xl p-4 bg-indigo-950/5 space-y-2">
            <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
              <FileJson className="h-3 w-3" />
              Header (Decoded)
            </span>
            <div className="p-3 bg-black/40 rounded-xl overflow-x-auto select-text max-h-40">
              {syntaxHighlight(decodedJwt.header)}
            </div>
          </div>

          {/* JWT Payload Block */}
          <div className="border border-border/80 rounded-2xl p-4 bg-emerald-950/5 space-y-2">
            <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <FileJson className="h-3 w-3" />
              Payload (Claims)
            </span>
            <div className="p-3 bg-black/40 rounded-xl overflow-x-auto select-text max-h-60">
              {syntaxHighlight(decodedJwt.payload)}
            </div>
          </div>

          {/* JWT Verification Input */}
          <div className="border border-border/80 rounded-2xl p-4 bg-card/30 space-y-3">
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Key className="h-3 w-3" />
              Local Signature Verification (Optional)
            </span>
            <div className="space-y-2">
              <textarea
                rows={2}
                value={verifyKey}
                onChange={(e) => setVerifyKey(e.target.value)}
                className="w-full bg-card border border-border rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:border-primary"
                placeholder="Enter HMAC Secret Key or RSA PEM Public Key..."
              />
              {onVerifySignature && (
                <button
                  onClick={() => onVerifySignature(verifyKey)}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/95 transition-all shadow-xs"
                >
                  Verify Key Signature
                </button>
              )}
            </div>

            {/* Verification Result Badge */}
            {jwtVerified && (
              <div className={`p-3 rounded-xl border flex items-start gap-2 ${
                jwtVerified.verified ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400" : "border-red-500/20 bg-red-500/5 text-red-600 dark:text-red-400"
              }`}>
                {jwtVerified.verified ? (
                  <ShieldCheck className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                )}
                <span className="text-xs font-semibold leading-relaxed">{jwtVerified.message}</span>
              </div>
            )}
          </div>

        </div>
      ) : (
        <div className="space-y-4">
          
          {/* Main output box */}
          <div className="relative border border-border/80 rounded-2xl bg-muted/10 p-4 select-text">
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Hash / Code Results</span>
            <pre className="text-xs font-mono text-foreground font-bold break-all leading-relaxed whitespace-pre-wrap">
              {result || "Awaiting calculation..."}
            </pre>
            {result && (
              <button
                onClick={handleCopy}
                className="absolute right-3 top-3 p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground transition-all"
                title="Copy output"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          {/* Hash Checksum Comparer (only for Hash SHA-512) */}
          {isHash && result && (
            <div className="border border-border/80 rounded-2xl p-4 bg-card/30 space-y-2">
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Compare Checksum</span>
              <div className="space-y-2">
                <input
                  type="text"
                  value={hashCompareVal}
                  onChange={(e) => setHashCompareVal(e.target.value)}
                  className="w-full bg-card border border-border rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-primary"
                  placeholder="Paste SHA-512 checksum hash to match..."
                />
                
                {hashCompareVal && (
                  <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-bold ${
                    hashMatches ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400" : "border-red-500/20 bg-red-500/5 text-red-600 dark:text-red-400"
                  }`}>
                    {hashMatches ? (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        <span>MATCHED: Both hashes are identical.</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4" />
                        <span>MISMATCH: Checksums do not match.</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
export { syntaxHighlight };
