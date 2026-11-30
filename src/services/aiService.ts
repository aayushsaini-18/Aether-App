/**
 * Service for communicating securely with the server-side AETHER AI endpoint.
 */

export interface ChatHistoryMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

export interface AiChatRequest {
  message: string;
  context?: string;
  history?: ChatHistoryMessage[];
}

export interface AiChatResponse {
  reply?: string;
  error?: string;
}

/**
 * Streams responses chunk-by-chunk from the server-side AETHER Gemini API endpoint.
 */
export async function queryAetherAiStream(
  message: string,
  context?: string,
  history?: ChatHistoryMessage[],
  onChunk?: (chunkText: string) => void,
  signal?: AbortSignal
): Promise<string> {
  if (!message || !message.trim()) {
    throw new Error('Message cannot be empty.');
  }

  const createAbortError = () => {
    const abortErr = new Error('Request was cancelled.');
    abortErr.name = 'AbortError';
    return abortErr;
  };

  if (signal?.aborted) {
    throw createAbortError();
  }

  let response: Response;
  try {
    response = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: message.trim(),
        context,
        history,
      }),
      signal,
    });
  } catch (err: any) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw createAbortError();
    }
    throw err;
  }

  if (!response.ok) {
    let errorMsg = `Server returned status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson.error) errorMsg = errJson.error;
    } catch {}
    throw new Error(errorMsg);
  }

  if (!response.body) {
    throw new Error('No response body received from server.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const dataStr = trimmed.slice(6);
          if (dataStr === '[DONE]') {
            break;
          }
          let parsed: any;
          try {
            parsed = JSON.parse(dataStr);
          } catch (e: any) {
            if (e.message !== 'Unexpected token' && !dataStr.includes('[DONE]')) {
              console.warn('SSE parsing note:', e?.message || e);
            }
            continue;
          }
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.text) {
            fullText += parsed.text;
            if (onChunk) {
              onChunk(parsed.text);
            }
          }
        }
      }
    }
  } catch (err: any) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      reader.cancel().catch(() => {});
      throw createAbortError();
    }
    throw err;
  } finally {
    reader.releaseLock();
  }

  return fullText;
}

/**
 * Fallback non-streaming call to queryAetherAi
 */
export async function queryAetherAi(
  message: string,
  context?: string,
  history?: ChatHistoryMessage[]
): Promise<string> {
  return queryAetherAiStream(message, context, history);
}


