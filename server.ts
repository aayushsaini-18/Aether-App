import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Lazy initialization of GoogleGenAI client on server-side
  const getAiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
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

      const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

      // Limit history payload to last 8 turns for performance optimization
      if (Array.isArray(history) && history.length > 0) {
        const slicedHistory = history.slice(-8);
        slicedHistory.forEach((h: any) => {
          if (
            (h?.role === "user" || h?.role === "model") &&
            Array.isArray(h?.parts) &&
            h.parts[0]?.text
          ) {
            contents.push({
              role: h.role,
              parts: [{ text: String(h.parts[0].text) }],
            });
          }
        });
      }

      contents.push({
        role: "user",
        parts: [{ text: promptText }],
      });

      // Set headers for Server-Sent Events (SSE) streaming
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const responseStream = await ai.models.generateContentStream({
        model: "gemini-3.6-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }

      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err: any) {
      console.error("AETHER AI Endpoint Error:", err?.message || err);
      if (!res.headersSent) {
        return res.status(500).json({
          error: "Failed to get response from AETHER AI. Please try again.",
          details: err?.message || "Internal server error",
        });
      } else {
        res.write(`data: ${JSON.stringify({ error: "Stream error occurred" })}\n\n`);
        res.end();
      }
    }
  });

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
