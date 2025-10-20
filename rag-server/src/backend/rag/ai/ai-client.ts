import type { AIRequest } from "../rag-types";

export abstract class AIClient {
  protected temperature = 0.7;
  protected systemMessage = "You are a helpful assistant.";

  abstract generateText(request: AIRequest): Promise<string>;
}
