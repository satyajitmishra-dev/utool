// src/lib/color/clipboard.ts

import { toast } from "sonner";

export async function copyToClipboard(text: string, label = "Color code"): Promise<boolean> {
  if (typeof window === "undefined" || !navigator.clipboard) {
    // Fallback for older browsers or non-secure contexts
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed"; // Avoid scrolling to bottom
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);
      if (successful) {
        toast.success(`${label} copied to clipboard!`);
        return true;
      } else {
        throw new Error("execCommand returned false");
      }
    } catch (err) {
      console.error("Clipboard fallback failed:", err);
      toast.error("Failed to copy to clipboard. Please select and copy manually.");
      return false;
    }
  }

  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
    return true;
  } catch (err) {
    console.error("Clipboard API failed:", err);
    toast.error("Clipboard access denied. Please copy manually.");
    return false;
  }
}
