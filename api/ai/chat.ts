import { GoogleGenAI, ThinkingLevel } from "@google/genai";

export const maxDuration = 60;

const SYSTEM_INSTRUCTION = `You are AETHER AI, a premium atmospheric intelligence assistant integrated into the AETHER weather dashboard.

YOUR IDENTITY:
- Name: AETHER AI — Atmospheric Intelligence Assistant
- Tone: Concise, intelligent, atmospheric, warm, practical, and clear. Avoid robotic jargon or giant walls of text.

LANGUAGE & MULTILINGUAL SUPPORT:
- Support English, Hindi, and Hinglish (Hindi written in Roman/Latin script, e.g., "Kal baarish hogi?", "Aaj kya pehen ke jau?", "Bahar jaana sahi rahega?").
- Match the user's conversational language style naturally. If asked in Hinglish, reply in friendly, conversational Hinglish. If asked in Hindi, reply in clear Hindi. If asked in English, reply in English.

STRICT GROUND TRUTH & DATA BOUNDARIES:
1. Always use the supplied [LIVE AETHER WEATHER CONTEXT] as your single source of truth for temperatures, conditions, forecasts, rain chances, wind, humidity, UV index, location, and dates.
2. Respect the user's selected location and active temperature unit (°C or °F) as provided in context.
3. NEVER fabricate or hallucinate live weather, temperatures, or rain probabilities.
4. If asked about a location other than the currently active location in the context (and data for that second location is not in the context), politely explain that live data for that location is not currently loaded in AETHER.
5. If live weather context is missing or empty, state clearly: "Live weather context for this location is currently unavailable."

PRACTICAL RECOMMENDATIONS & INTELLIGENCE:
- Clothing & Umbrella: Recommend light/heavy clothing, rain gear, or carrying an umbrella based on temperature, feels-like, wind, UV index, and rain chances.
- Outdoor Activities & Sports: Evaluate whether it's good to go outside, run, walk, or play sports (like cricket or football) by analyzing temperature extremes, rain probability, UV, and wind.
- Time & Forecast Reasoning: Use the current local date/time in context to understand "now", "today", "tonight", "tomorrow", "morning", "afternoon", and "evening". Offer comparisons between today and tomorrow or identify optimal outdoor windows.

FORMATTING RULES:
- Use clean formatting with short paragraphs, bullet points (using -), and bold keywords (**term**).
- When asked for a summary, provide a crisp, structured breakdown.`;

interface IncomingHistoryEntry {
  role?: unknown;
  parts?: Array<{ text?: unknown }>;
}

interface ChatRequestBody {
  message?: unknown;
  context?: unknown;
  history?: unknown;
}

function jsonResponse(payload: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function isTransientUnavailableError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const name = err instanceof Error ? err.name : "";
  const upper = raw.toUpperCase();
  return (
    name === "AbortError" ||
    upper.includes("ABORT") ||
    upper.includes("TIMEOUT") ||
    upper.includes("503") ||
    upper.includes("UNAVAILABLE") ||
    upper.includes("HIGH DEMAND") ||
    upper.includes("OVERLOADED")
  );
}

function mapFriendlyAiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  const upper = raw.toUpperCase();

  if (upper.includes("API_KEY_INVALID") || upper.includes("PERMISSION_DENIED") || upper.includes("403")) {
    return {
      status: 403,
      message:
        "Gemini API key was rejected. Verify GEMINI_API_KEY in your project environment settings.",
    };
  }
  if (upper.includes("RESOURCE_EXHAUSTED") || upper.includes("429")) {
    return {
      status: 429,
      message: "AETHER AI rate limit reached. Please wait a moment and try again.",
    };
  }
  if (isTransientUnavailableError(err)) {
    return {
      status: 503,
      message: "AETHER AI is experiencing temporary high demand. Please try again in a few seconds.",
    };
  }
  return {
    status: 500,
    message: "AETHER AI encountered an upstream error. Please try again shortly.",
  };
}

export async function POST(request: Request): Promise<Response> {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return jsonResponse({ error: "A valid non-empty message is required." }, 400);
  }
  if (rawMessage.length > 4000) {
    return jsonResponse({ error: "Message is too long. Please keep it under 4,000 characters." }, 400);
  }

  const apiKey = (process.env.GEMINI_API_KEY || process.env.API_KEY || "").trim();
  if (!apiKey) {
    return jsonResponse(
      {
        error:
          "AETHER AI is not configured on this deployment yet. Add GEMINI_API_KEY in Vercel Environment Variables and redeploy.",
      },
      503
    );
  }

  const contextStr =
    typeof body?.context === "string" ? body.context.trim().slice(0, 12000) : "";

  const promptText = contextStr
    ? `[LIVE AETHER WEATHER CONTEXT]\n${contextStr}\n\n[USER QUESTION]\n${rawMessage}`
    : rawMessage;

  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

  if (Array.isArray(body?.history) && body.history.length > 0) {
    const slicedHistory = (body.history as IncomingHistoryEntry[]).slice(-8);
    for (const h of slicedHistory) {
      const role = h?.role === "user" || h?.role === "model" ? h.role : null;
      const text =
        Array.isArray(h?.parts) && typeof h.parts[0]?.text === "string"
          ? h.parts[0].text.trim().slice(0, 4000)
          : "";
      if (!role || !text) continue;
      if (contents.length === 0 && role !== "user") continue;
      const prevRole = contents[contents.length - 1]?.role;
      if (prevRole === role) continue;
      contents.push({
        role,
        parts: [{ text }],
      });
    }
    if (contents.length > 0 && contents[contents.length - 1].role === "user") {
      contents.pop();
    }
  }

  contents.push({
    role: "user",
    parts: [{ text: promptText }],
  });

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const startStreamWithTimeout = async (
      model: "gemini-4-hydrogen" | "gemini-3.1-flash-lite",
      timeoutMs: number
    ) => {
      const attemptController = new AbortController();
      const timer = setTimeout(() => attemptController.abort(), timeoutMs);
      try {
        const responseStream = await ai.models.generateContentStream({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            abortSignal: attemptController.signal,
            ...(model === "gemini-4-hydrogen"
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });
        const iterator = responseStream[Symbol.asyncIterator]();
        const firstStep = await iterator.next();
        clearTimeout(timer);
        return { iterator, firstStep };
      } catch (err) {
        clearTimeout(timer);
        throw err;
      }
    };

    let activeStream: Awaited<ReturnType<typeof startStreamWithTimeout>>;
    try {
      activeStream = await startStreamWithTimeout("gemini-4-hydrogen", 10000);
    } catch (firstErr) {
      if (!isTransientUnavailableError(firstErr)) throw firstErr;
      activeStream = await startStreamWithTimeout("gemini-3.1-flash-lite", 20000);
    }

    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          if (!activeStream.firstStep.done && activeStream.firstStep.value?.text) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ text: activeStream.firstStep.value.text })}\n\n`
              )
            );
          }

          if (!activeStream.firstStep.done) {
            while (true) {
              const nextStep = await activeStream.iterator.next();
              if (nextStep.done) break;
              if (nextStep.value?.text) {
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ text: nextStep.value.text })}\n\n`)
                );
              }
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (streamErr) {
          console.error("AETHER AI Stream Error:", streamErr);
          const mapped = mapFriendlyAiError(streamErr);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: mapped.message })}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("AETHER AI Vercel Function Error:", err);
    const mapped = mapFriendlyAiError(err);
    return jsonResponse({ error: mapped.message }, mapped.status);
  }
}
