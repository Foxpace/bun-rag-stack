import type { AIRequest } from "../rag-types";
import { AIClient } from "./ai-client";
import { GoogleGenAI } from "@google/genai";

export class GeminiAIClient extends AIClient {
  private ai = new GoogleGenAI({});
  private defaultModel = "gemini-2.5-flash";

  constructor() {
    super();
  }

  async generateText(aiRequest: AIRequest): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: aiRequest.model ?? this.defaultModel,
      contents: aiRequest.prompt,
      config: {
        systemInstruction: aiRequest.systemMessage ?? this.systemMessage,
        temperature: aiRequest.temperature ?? this.temperature,
        maxOutputTokens: aiRequest.maxTokens,
      },
    });
    return response.text ?? "";
  }
}
