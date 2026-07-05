// src/lib/developer/clipboard.ts

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined" || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error("Clipboard copy failed:", err);
    return false;
  }
}

export async function pasteFromClipboard(): Promise<string> {
  if (typeof window === "undefined" || !navigator.clipboard) {
    return "";
  }
  try {
    return await navigator.clipboard.readText();
  } catch (err) {
    console.error("Clipboard paste failed:", err);
    return "";
  }
}
