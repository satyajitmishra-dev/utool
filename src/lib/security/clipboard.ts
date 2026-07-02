// src/lib/security/clipboard.ts

import { toast } from "sonner";

export async function copyToClipboard(text: string, label = "Content"): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied to clipboard!`);
      return true;
    }
    
    // Fallback selection copy
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand("copy");
    document.body.removeChild(textarea);
    
    if (success) {
      toast.success(`${label} copied to clipboard (fallback)!`);
      return true;
    }
    toast.error("Failed to copy to clipboard.");
    return false;
  } catch (err) {
    toast.error("Clipboard permission denied or unavailable.");
    return false;
  }
}

export async function readFromClipboard(): Promise<string> {
  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      const text = await navigator.clipboard.readText();
      return text;
    }
    return "";
  } catch {
    toast.error("Failed to paste from clipboard: access denied.");
    return "";
  }
}
