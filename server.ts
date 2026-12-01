import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy initialization of GoogleGenAI client on server-side
  const getAiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not configured.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  // Secure Server-Side Gemini API Endpoint (Streaming SSE)
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { message, context, history } = req.body || {};
      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "A valid string message parameter is required." });
      }

      const ai = getAiClient();

      const systemInstruction = `You are AETHER AI, a premium atmospheric intelligence assistant integrated into the AETHER weather dashboard.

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

      let promptText = message;
      if (context && typeof context === "string" && context.trim().length > 0) {
        promptText = `[LIVE AETHER WEATHER CONTEXT]\n${context}\n\n[USER QUESTION]\n${message}`;
      }

      const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

      // Sanitize & limit history payload to last 8 turns, enforcing valid user/model alternation
      if (Array.isArray(history) && history.length > 0) {
        const slicedHistory = history.slice(-8);
        for (const h of slicedHistory) {
          const role = h?.role === "user" || h?.role === "model" ? h.role : null;
          const text = Array.isArray(h?.parts) && h.parts[0]?.text ? String(h.parts[0].text).trim() : "";
          if (!role || !text) continue;
          if (contents.length === 0 && role !== "user") continue;
          const prevRole = contents[contents.length - 1]?.role;
          if (prevRole === role) continue;
          contents.push({
            role,
            parts: [{ text }],
          });
        }
        // Ensure the history does not end on a user turn before we append the new user prompt
        if (contents.length > 0 && contents[contents.length - 1].role === "user") {
          contents.pop();
        }
      }

      contents.push({
        role: "user",
        parts: [{ text: promptText }],
      });

      const isTransientUnavailable = (err: unknown): boolean => {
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
      };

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
              systemInstruction,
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

      // Acquire the first chunk BEFORE setting SSE headers so stalls/503s fall back cleanly
      let activeStream: Awaited<ReturnType<typeof startStreamWithTimeout>>;
      try {
        activeStream = await startStreamWithTimeout("gemini-4-hydrogen", 10000);
      } catch (firstErr) {
        if (!isTransientUnavailable(firstErr)) throw firstErr;
        activeStream = await startStreamWithTimeout("gemini-3.1-flash-lite", 20000);
      }

      // Set headers for Server-Sent Events (SSE) streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();

      if (!activeStream.firstStep.done && activeStream.firstStep.value?.text) {
        res.write(`data: ${JSON.stringify({ text: activeStream.firstStep.value.text })}\n\n`);
      }

      if (!activeStream.firstStep.done) {
        while (true) {
          const nextStep = await activeStream.iterator.next();
          if (nextStep.done) break;
          if (nextStep.value?.text) {
            res.write(`data: ${JSON.stringify({ text: nextStep.value.text })}\n\n`);
          }
        }
      }

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err: any) {
      console.error("AETHER AI Endpoint Error:", err?.message || err);
      const raw = String(err?.message || "");
      const upper = raw.toUpperCase();
      let status = 500;
      let errorMessage = "AETHER AI couldn't respond right now. Please try again.";
      if (upper.includes("GEMINI_API_KEY")) {
        status = 503;
        errorMessage = "AETHER AI is not configured yet. Add GEMINI_API_KEY in project secrets.";
      } else if (upper.includes("API_KEY_INVALID") || upper.includes("PERMISSION_DENIED") || upper.includes("403")) {
        status = 403;
        errorMessage = "Gemini API key was rejected. Check GEMINI_API_KEY in Settings → Secrets.";
      } else if (upper.includes("RESOURCE_EXHAUSTED") || upper.includes("429")) {
        status = 429;
        errorMessage = "AETHER AI rate limit reached. Please wait a moment and try again.";
      } else if (
        upper.includes("503") ||
        upper.includes("UNAVAILABLE") ||
        upper.includes("HIGH DEMAND") ||
        upper.includes("ABORT") ||
        upper.includes("TIMEOUT")
      ) {
        status = 503;
        errorMessage = "AETHER AI is experiencing temporary high demand. Please try again in a few seconds.";
      }
      if (!res.headersSent) {
        return res.status(status).json({
          error: errorMessage,
        });
      } else {
        res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
        res.end();
      }
    }
  });

  // Secure Server-Side CARTO Raster Tile Proxy (keeps MAP_API_KEY exclusively on the server)
  const handleMapTileProxy = async (req: express.Request, res: express.Response) => {
    try {
      const zStr = String(req.params.z ?? req.query.z ?? "");
      const xStr = String(req.params.x ?? req.query.x ?? "");
      const yStr = String(req.params.y ?? req.query.y ?? "");

      if (!/^\d+$/.test(zStr) || !/^\d+$/.test(xStr) || !/^\d+$/.test(yStr)) {
        return res.status(400).json({ error: "Invalid tile coordinates." });
      }

      const z = Number.parseInt(zStr, 10);
      const x = Number.parseInt(xStr, 10);
      const y = Number.parseInt(yStr, 10);

      if (z < 0 || z > 19) {
        return res.status(400).json({ error: "Zoom level out of range." });
      }

      const maxTileIndex = 2 ** z;
      if (x < 0 || x >= maxTileIndex || y < 0 || y >= maxTileIndex) {
        return res.status(400).json({ error: "Tile coordinates out of bounds." });
      }

      const mapApiKey = (
        process.env.MAP_API_KEY ||
        process.env.CARTO_API_KEY ||
        process.env.CARTO_MAP_API_KEY ||
        ""
      ).trim();

      if (!mapApiKey) {
        return res.status(503).json({ error: "MAP_API_KEY is not configured." });
      }

      const requestedStyle = String(req.query.style ?? "dark_all");
      const allowedStyles: Record<string, string> = {
        dark_all: "dark_all",
        voyager: "voyager",
      };
      const style = allowedStyles[requestedStyle] || "dark_all";
      const retinaSuffix = req.query.r === "@2x" ? "@2x" : "";

      const upstreamUrl = new URL(
        `https://basemaps.cartocdn.com/rastertiles/${style}/${z}/${x}/${y}${retinaSuffix}.png`
      );
      upstreamUrl.searchParams.set("key", mapApiKey);

      const upstreamRes = await fetch(upstreamUrl.toString(), {
        headers: {
          "User-Agent": "aistudio-build",
          Accept: "image/png,image/*;q=0.8",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!upstreamRes.ok) {
        return res
          .status(upstreamRes.status === 401 || upstreamRes.status === 403 ? 503 : 502)
          .json({ error: "Upstream map tile service returned an error." });
      }

      const contentType = upstreamRes.headers.get("content-type") || "";
      if (!contentType.toLowerCase().startsWith("image/")) {
        return res.status(502).json({ error: "Unexpected response from map tile service." });
      }

      const arrayBuffer = await upstreamRes.arrayBuffer();
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.send(Buffer.from(arrayBuffer));
    } catch {
      return res.status(502).json({ error: "Unable to load map tile." });
    }
  };

  app.get("/api/map/tiles", handleMapTileProxy);
  app.get("/api/map/tiles/:z/:x/:y.png", handleMapTileProxy);

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Vite Middleware integration for development / Static file serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
