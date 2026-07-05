// src/lib/developer/download.ts

export function downloadFile(content: string, filename: string, mimeType = "text/plain"): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToFormat(
  content: string,
  format: "txt" | "json" | "csv" | "md" | "xml" | "yaml",
  baseFilename: string
): void {
  let fileContent = content;
  let ext = "txt";
  let mimeType = "text/plain";

  switch (format) {
    case "json":
      ext = "json";
      mimeType = "application/json";
      try {
        // Ensure it's pretty formatted JSON if it's already JSON
        const parsed = JSON.parse(content);
        fileContent = JSON.stringify(parsed, null, 2);
      } catch {
        fileContent = JSON.stringify({ content }, null, 2);
      }
      break;
    case "csv":
      ext = "csv";
      mimeType = "text/csv";
      // Convert lines to simple CSV
      fileContent = content
        .split("\n")
        .map(line => `"${line.replace(/"/g, '""')}"`)
        .join("\n");
      break;
    case "md":
      ext = "md";
      mimeType = "text/markdown";
      fileContent = `# Exported Output\n\n\`\`\`\n${content}\n\`\`\``;
      break;
    case "xml":
      ext = "xml";
      mimeType = "application/xml";
      break;
    case "yaml":
      ext = "yaml";
      mimeType = "text/yaml";
      break;
  }

  downloadFile(fileContent, `${baseFilename}.${ext}`, mimeType);
}

export function printContent(content: string, title = "UTool Print Output"): void {
  if (typeof window === "undefined") return;
  const printWindow = window.open("", "_blank");
  if (!printWindow) return;

  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: monospace; padding: 20px; white-space: pre-wrap; word-break: break-all; }
        </style>
      </head>
      <body>
        ${content.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
  printWindow.close();
}
