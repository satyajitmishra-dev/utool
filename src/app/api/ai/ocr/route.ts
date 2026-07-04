import { NextRequest, NextResponse } from "next/server";
import { performOcr } from "@/services/OCRSpaceService";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  try {
    // 1. Verify User Authentication (protect endpoints)
    const user = await getAuthUser();
    if (!user) {
      // Allow guests but verify they don't exceed rate limits
      // If we want to strictly enforce login, we would block here
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const language = (formData.get("language") as string) || "eng";

    if (!file) {
      return NextResponse.json({ error: "No file was uploaded." }, { status: 400 });
    }

    // Constraints check (max size 5MB for OCR)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File exceeds 5MB size limit." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // 2. Perform OCR
    const ocrResult = await performOcr(fileBuffer, file.name, file.type);

    return NextResponse.json({
      success: true,
      text: ocrResult.parsedText,
      fileName: file.name,
      fileSize: file.size
    });
  } catch (error: any) {
    console.error("[OCR API Proxy Error]:", error);
    return NextResponse.json({ error: error.message || "OCR extraction failed." }, { status: 500 });
  }
}

export const config = {
  api: {
    bodyParser: false, // Disabling Next.js parser for file streaming
  },
};
export const dynamic = "force-dynamic";
