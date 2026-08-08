import { AIClient } from "./ai-client";
import type { AIRequest } from "../rag-types";

interface ChatCompletionResponse {
  choices?: Array<{
    message?: { content?: string | null };
  }>;
  error?: { message?: string };
}

const parseTimeout = (value: string | undefined): number => {
  const timeout = Number(value ?? 60_000);
  return Number.isFinite(timeout) && timeout > 0 ? timeout : 60_000;
};

/**
 * Client for llama.cpp's `llama-server` and other OpenAI-compatible
 * `/v1/chat/completions` endpoints.
 */
export class OpenAICompatibleClient extends AIClient {
  private readonly baseUrl = (process.env.LLM_BASE_URL ?? "http://localhost:8080/v1").replace(
    /\/$/,
    ""
  );
  private readonly defaultModel = process.env.LLM_MODEL ?? "local-model";
  private readonly apiKey = process.env.LLM_API_KEY;
  private readonly timeoutMs = parseTimeout(process.env.LLM_TIMEOUT_MS);

  async generateText(request: AIRequest): Promise<string> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
      },
      signal: AbortSignal.timeout(this.timeoutMs),
      body: JSON.stringify({
        model: request.model ?? this.defaultModel,
        messages: [
          { role: "system", content: request.systemMessage ?? this.systemMessage },
          { role: "user", content: request.prompt },
        ],
        temperature: request.temperature ?? this.temperature,
        ...(request.maxTokens === undefined ? {} : { max_tokens: request.maxTokens }),
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as ChatCompletionResponse;
    if (!response.ok) {
      throw new Error(
        payload.error?.message ?? `LLM request failed with HTTP ${response.status}`
      );
    }

    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("LLM response did not contain a completion");
    }

    return content;
  }
}
