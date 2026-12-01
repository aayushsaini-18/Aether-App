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
    let errorMsg =
      response.status === 404
        ? 'AETHER AI backend endpoint (/api/ai/chat) is not available on this host yet.'
        : `Server returned status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.error && typeof errJson.error === 'string') {
        errorMsg = errJson.error;
      }
    } catch {
      // Non-JSON error body (e.g. HTML 404/502 page) — keep clean fallback message
    }
    throw new Error(errorMsg);
  }

  if (!response.body) {
    throw new Error('No response body received from server.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  const processEventBlock = (block: string): boolean => {
    const trimmed = block.trim();
    if (!trimmed.startsWith('data:')) return false;
    const dataStr = trimmed.slice(5).trim();
    if (!dataStr || dataStr === '[DONE]') {
      return dataStr === '[DONE]';
    }
    let parsed: { text?: string; error?: string };
    try {
      parsed = JSON.parse(dataStr);
    } catch {
      return false;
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
    return false;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          processEventBlock(buffer);
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() || '';

      let reachedDone = false;
      for (const block of blocks) {
        if (processEventBlock(block)) {
          reachedDone = true;
          break;
        }
      }
      if (reachedDone) break;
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


