import { Ollama } from "ollama";
import { AIClient } from "./ai-client";
import type { AIRequest } from "../rag-types";

export class OllamaAIClient extends AIClient {
  private ai = new Ollama({
    host: `http://${process.env.OLLAMA_HOST || "localhost"}:${
      process.env.OLLAMA_PORT || "11434"
    }`,
  });
  private defaultModel = "gpt-oss:20b";

  constructor() {
    super();
  }

  async generateText(aiRequest: AIRequest): Promise<string> {
    const response = await this.ai.generate({
      model: aiRequest.model ?? this.defaultModel,
      prompt: aiRequest.prompt,
      system: aiRequest.systemMessage ?? this.systemMessage,
      options: {
        temperature: aiRequest.temperature ?? this.temperature,
        num_predict: aiRequest.maxTokens,
      },
    });
    return response.response ?? "";
  }
}
