import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

/**
 * Downloads text as a plain text or markdown file
 */
export function downloadTextFile(content: string, fileName: string, fileExtension: "txt" | "md"): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.${fileExtension}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads content as an HTML-compatible MS Word (.docx) document
 */
export function downloadDocxFile(content: string, title: string): void {
  // We can format the docx using HTML formatting wrapped in Word namespace headers
  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <title>${title}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; }
        h1 { color: #2563eb; }
        h2 { color: #1e40af; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
        code { font-family: Consolas, monospace; background: #f3f4f6; padding: 2px 4px; }
        pre { background: #f3f4f6; padding: 12px; border-radius: 6px; font-family: Consolas, monospace; }
        table { border-collapse: collapse; width: 100%; margin: 16px 0; }
        th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; }
        th { background: #f9fafb; }
      </style>
    </head>
    <body>
      ${content.replace(/\n/g, "<br/>")}
    </body>
    </html>
  `;

  const blob = new Blob([htmlContent], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.toLowerCase().replace(/\s+/g, "_")}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates a clean PDF document from text using pdf-lib
 */
export async function downloadPdfFile(text: string, title: string): Promise<void> {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage([595.276, 841.890]); // A4 Size
  const { width, height } = page.getSize();
  
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  let yPosition = height - 50;
  const margin = 50;
  const maxLineWidth = width - 2 * margin;

  // Title
  page.drawText(title, {
    x: margin,
    y: yPosition,
    size: 20,
    font: fontBold,
    color: rgb(0.145, 0.388, 0.921)
  });
  yPosition -= 40;

  // Simple text wrapping helper
  const words = text.replace(/\r/g, "").split(/\s+/);
  let line = "";
  
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    const testWidth = font.widthOfTextAtSize(testLine, 11);
    
    if (testWidth > maxLineWidth) {
      page.drawText(line, {
        x: margin,
        y: yPosition,
        size: 11,
        font: font,
        color: rgb(0.1, 0.1, 0.1)
      });
      yPosition -= 16;
      line = word;
      
      // Page break check
      if (yPosition < margin) {
        page = pdfDoc.addPage([595.276, 841.890]);
        yPosition = height - 50;
      }
    } else {
      line = testLine;
    }
  }

  // Draw last line
  if (line) {
    page.drawText(line, {
      x: margin,
      y: yPosition,
      size: 11,
      font: font
    });
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.toLowerCase().replace(/\s+/g, "_")}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
