import { expect, it, mock } from "bun:test";
import { OpenAICompatibleClient } from "../src/backend/rag/ai/openai-compatible-client";

it("uses the OpenAI chat-completions contract", async () => {
  let receivedPayload: unknown;
  let receivedAuthorization: string | null = null;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mock(async (_url: string | URL | Request, init?: RequestInit) => {
    receivedAuthorization = new Headers(init?.headers).get("authorization");
    receivedPayload = JSON.parse(String(init?.body));
    return Response.json({
      choices: [{ message: { content: "  A grounded completion.  " } }],
    });
  }) as unknown as typeof fetch;

  const previousEnvironment = {
    baseUrl: process.env.LLM_BASE_URL,
    model: process.env.LLM_MODEL,
    apiKey: process.env.LLM_API_KEY,
  };
  process.env.LLM_BASE_URL = "http://localhost:8080/v1/";
  process.env.LLM_MODEL = "test-model";
  process.env.LLM_API_KEY = "test-key";

  try {
    const completion = await new OpenAICompatibleClient().generateText({
      prompt: "What is RAG?",
      temperature: 0.2,
      maxTokens: 42,
      systemMessage: "Answer from the supplied context only.",
    });

    expect(completion).toBe("A grounded completion.");
    expect(receivedAuthorization as string | null).toBe("Bearer test-key");
    expect(receivedPayload).toEqual({
      model: "test-model",
      messages: [
        { role: "system", content: "Answer from the supplied context only." },
        { role: "user", content: "What is RAG?" },
      ],
      temperature: 0.2,
      max_tokens: 42,
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (previousEnvironment.baseUrl === undefined) delete process.env.LLM_BASE_URL;
    else process.env.LLM_BASE_URL = previousEnvironment.baseUrl;
    if (previousEnvironment.model === undefined) delete process.env.LLM_MODEL;
    else process.env.LLM_MODEL = previousEnvironment.model;
    if (previousEnvironment.apiKey === undefined) delete process.env.LLM_API_KEY;
    else process.env.LLM_API_KEY = previousEnvironment.apiKey;
  }
});
