import { NextRequest, NextResponse } from "next/server";
import { removeBackground } from "@/services/ClipdropService";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No image file was uploaded." }, { status: 400 });
    }

    // Constraints check (max size 10MB)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Image file exceeds 10MB limit." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // Call Clipdrop background removal
    const resultBuffer = await removeBackground(fileBuffer, file.name, file.type);

    return new Response(resultBuffer, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, max-age=3600"
      }
    });
  } catch (error: any) {
    console.error("[Clipdrop API Proxy Error]:", error);
    return NextResponse.json({ error: error.message || "Background removal failed." }, { status: 500 });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
export const dynamic = "force-dynamic";
