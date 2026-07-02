// src/lib/color/download.ts

import { RGBA, rgbToHex } from "./converters";

// Trigger a client-side file download
export function downloadFile(content: BlobPart, fileName: string, contentType: string): void {
  if (typeof window === "undefined") return;
  
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// 1. Export as JSON
export function downloadPaletteAsJson(colors: RGBA[], name = "utool-palette"): void {
  const data = colors.map((c) => ({
    hex: rgbToHex(c),
    rgb: `rgb(${c.r}, ${c.g}, ${c.b})`,
    rgba: `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})`
  }));
  const content = JSON.stringify({ paletteName: name, colors: data }, null, 2);
  downloadFile(content, `${name}.json`, "application/json");
}

// 2. Export as CSS Variables
export function downloadPaletteAsCss(colors: RGBA[], name = "utool-palette"): void {
  let content = `/* CSS Variables for ${name} */\n:root {\n`;
  colors.forEach((c, idx) => {
    content += `  --color-primary-${idx + 1}: ${rgbToHex(c)};\n`;
  });
  content += "}\n";
  downloadFile(content, `${name}.css`, "text/css");
}

// 3. Export as SVG Swatches
export function downloadPaletteAsSvg(colors: RGBA[], name = "utool-palette"): void {
  const swatchWidth = 100;
  const swatchHeight = 100;
  const gap = 10;
  const width = colors.length * (swatchWidth + gap) - gap + 40;
  const height = swatchHeight + 80;

  let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background-color: #111116; font-family: sans-serif; border-radius: 16px;">\n`;
  svgContent += `  <text x="20" y="35" fill="#ffffff" font-size="16" font-weight="bold">${name}</text>\n`;

  colors.forEach((c, idx) => {
    const x = 20 + idx * (swatchWidth + gap);
    const y = 50;
    const hex = rgbToHex(c);
    
    svgContent += `  <rect x="${x}" y="${y}" width="${swatchWidth}" height="${swatchHeight}" rx="12" fill="${hex}" />\n`;
    svgContent += `  <text x="${x + swatchWidth/2}" y="${y + swatchHeight + 20}" fill="#888899" font-size="10" text-anchor="middle">${hex}</text>\n`;
  });

  svgContent += `</svg>`;
  downloadFile(svgContent, `${name}.svg`, "image/svg+xml");
}

// 4. Export as Adobe Swatch Exchange (ASE) Binary
export function downloadPaletteAsAse(colors: RGBA[], name = "utool-palette"): void {
  try {
    // ASE Format:
    // Header: "ASEF" (4 bytes)
    // Version: 1.0 (Major 1, Minor 0) -> 0x00010000 (4 bytes)
    // Number of blocks: N -> (4 bytes)
    // For each color block:
    //   Block type: 0x0001 (Color) -> (2 bytes)
    //   Block size: (4 bytes)
    //   Name size: M -> (2 bytes, includes null terminator)
    //   Name: character UTF-16 BE sequence + null -> (M * 2 bytes)
    //   Color model: "RGB " -> (4 bytes)
    //   Channels: r, g, b float32 -> (3 * 4 = 12 bytes)
    //   Color type: Spot (0x0001) or Normal (0x0002) -> (2 bytes)

    // Calculate total buffer size
    let totalSize = 12; // 4 + 4 + 4
    colors.forEach((_, idx) => {
      const colorName = `Color ${idx + 1}`;
      const nameBytes = (colorName.length + 1) * 2;
      totalSize += 2 + 4 + 2 + nameBytes + 4 + 12 + 2; // blockHeader (6) + nameLen (2) + name + model (4) + channels (12) + type (2)
    });

    const buffer = new ArrayBuffer(totalSize);
    const view = new DataView(buffer);

    // Header
    view.setUint8(0, 65); // 'A'
    view.setUint8(1, 83); // 'S'
    view.setUint8(2, 69); // 'E'
    view.setUint8(3, 70); // 'F'

    // Version
    view.setUint16(4, 1);
    view.setUint16(6, 0);

    // Blocks Count
    view.setUint32(8, colors.length);

    let offset = 12;
    colors.forEach((c, idx) => {
      const colorName = `Color ${idx + 1}`;
      const nameLen = colorName.length + 1; // including null terminator
      const nameBytes = nameLen * 2;
      
      // Block type: Color = 0x0001
      view.setUint16(offset, 1);
      offset += 2;

      // Block size (2 bytes nameLen + nameBytes + 4 bytes model + 12 bytes channels + 2 bytes type)
      const blockSize = 2 + nameBytes + 4 + 12 + 2;
      view.setUint32(offset, blockSize);
      offset += 4;

      // Name length
      view.setUint16(offset, nameLen);
      offset += 2;

      // Name string characters in UTF-16 BE
      for (let i = 0; i < colorName.length; i++) {
        view.setUint16(offset, colorName.charCodeAt(i));
        offset += 2;
      }
      view.setUint16(offset, 0); // null terminator
      offset += 2;

      // Color Model "RGB "
      view.setUint8(offset, 82); // 'R'
      view.setUint8(offset + 1, 71); // 'G'
      view.setUint8(offset + 2, 66); // 'B'
      view.setUint8(offset + 3, 32); // ' '
      offset += 4;

      // Channels: Red, Green, Blue as Float32 (0.0 to 1.0)
      view.setFloat32(offset, c.r / 255);
      view.setFloat32(offset + 4, c.g / 255);
      view.setFloat32(offset + 8, c.b / 255);
      offset += 12;

      // Color type: Normal = 2
      view.setUint16(offset, 2);
      offset += 2;
    });

    const blob = new Blob([buffer], { type: "application/octet-stream" });
    downloadFile(blob, `${name}.ase`, "application/octet-stream");
  } catch (err) {
    console.error("ASE Download Generation failed, falling back to JSON:", err);
    downloadPaletteAsJson(colors, name);
  }
}
