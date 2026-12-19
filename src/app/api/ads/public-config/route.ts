import { NextResponse } from "next/server";
import { getPublicMonetizationConfig } from "@/lib/ads/monetization-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getPublicMonetizationConfig();
    return NextResponse.json(config, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    console.error("[GET /api/ads/public-config] Error:", err);
    return NextResponse.json(
      { error: "Unable to load public monetization configuration." },
      { status: 500 }
    );
  }
}
