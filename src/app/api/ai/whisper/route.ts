import { NextRequest, NextResponse } from "next/server";
import { transcribeMedia } from "@/services/GroqWhisperService";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No audio file was uploaded." }, { status: 400 });
    }

    // Constraints check (max size 25MB for audio files)
    const MAX_SIZE = 25 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Audio file exceeds 25MB size limit." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // 1. Transcribe Media
    const whisperResult = await transcribeMedia(fileBuffer, file.name, file.type);
    
    // Calculate total duration from segment timestamps
    const segments = whisperResult.segments || [];
    const duration = segments.length > 0 ? segments[segments.length - 1].end : 0;

    return NextResponse.json({
      success: true,
      text: whisperResult.text,
      segments: whisperResult.segments,
      duration, // Duration in seconds (useful for dynamic pricing)
      fileName: file.name,
      fileSize: file.size
    });
  } catch (error: any) {
    console.error("[Whisper API Proxy Error]:", error);
    return NextResponse.json({ error: error.message || "Audio transcription failed." }, { status: 500 });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
export const dynamic = "force-dynamic";
