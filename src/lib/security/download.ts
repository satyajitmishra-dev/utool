// src/lib/security/download.ts

import { toast } from "sonner";

export function downloadFile(content: string, filename: string, mimeType = "text/plain"): void {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${filename} successfully!`);
  } catch (err: any) {
    toast.error(`Download failed: ${err.message || "Unknown error"}`);
  }
}

export function downloadAsJson(data: any, filename = "security-tokens.json"): void {
  const content = JSON.stringify(data, null, 2);
  downloadFile(content, filename, "application/json");
}

export function downloadAsCsv(headers: string[], rows: string[][], filename = "security-export.csv"): void {
  const csvContent = [
    headers.join(","),
    ...rows.map(row => row.map(val => `"${val.replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  downloadFile(csvContent, filename, "text/csv");
}
