import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-server";
import { getRateLimiter } from "@/lib/redis";

const GROQ_API_KEY = process.env.GROQ_API_KEY;

export async function POST(req: NextRequest) {
  try {
    if (!GROQ_API_KEY) {
      return NextResponse.json({ error: "Groq API key is missing on the server." }, { status: 500 });
    }

    const body = await req.json();
    const { prompt, systemPrompt, model, temperature, top_p, max_tokens } = body;

    if (!prompt) {
      return NextResponse.json({ error: "Missing required parameter 'prompt'." }, { status: 400 });
    }

    // 1. Verify Authentication
    const user = await getAuthUser();
    const uid = user?.uid || "guest";
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    
    // 2. Enforce Rate Limiting
    const limiter = getRateLimiter(user ? "pro" : "free");
    const rateLimitResult = await limiter.limit(`ai_generate:${user ? uid : ip}`);
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
    }

    // 3. Select Target Model
    const targetModel = model || "llama-3.3-70b-versatile";

    // 4. Request Groq API
    const groqPayload = {
      model: targetModel,
      messages: [
        ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
        { role: "user", content: prompt }
      ],
      temperature: typeof temperature === "number" ? temperature : 0.7,
      top_p: typeof top_p === "number" ? top_p : 0.9,
      max_tokens: typeof max_tokens === "number" ? max_tokens : 2048,
      stream: true
    };

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(groqPayload)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("[Groq Completion Error]:", errText);
      return NextResponse.json({ error: `Groq Service Error: ${errText}` }, { status: response.status });
    }

    // 5. Pipe response stream back to client
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        const decoder = new TextDecoder();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            const chunk = decoder.decode(value, { stream: true });
            controller.enqueue(new TextEncoder().encode(chunk));
          }
        } catch (err) {
          console.error("[Stream Pipe Error]:", err);
          controller.error(err);
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive"
      }
    });
  } catch (error: any) {
    console.error("[AI Generate Route Error]:", error);
    return NextResponse.json({ error: error.message || "Failed to generate response." }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";
