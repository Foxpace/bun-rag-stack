import { createSuccessResponse } from "@/common/responses";
import type { VectorDB } from "../vectorDB/types/vector-db";
import type { AIClient } from "./ai/ai-client";
import { RAGRequestSchema } from "./rag-types";

export class RAGClient {
  private vectorDB: VectorDB;
  private aiClient: AIClient;

  constructor(aiClient: AIClient, vectorDB: VectorDB) {
    this.aiClient = aiClient;
    this.vectorDB = vectorDB;
  }

  async processQuery(request: Request): Promise<Response> {
    const body = await request.json();
    const result = RAGRequestSchema.parse(body);

    if (!result) {
      throw new Error("Invalid RAG request");
    }

    const collection = await this.vectorDB.getCollection(result.collection);
    const ragResults = await collection?.query({
      queryTexts: [result.query],
      nResults: result.dbResultsCount ?? 5,
    });

    const documents = ragResults?.documents
      .flat()
      .filter((doc): doc is string => doc != null);
    if (!documents) {
      return createSuccessResponse({
        answer: "No relevant documents found.",
        sources: [],
        metadata: {},
      });
    }

    const prompt = `Using the following documents:\n\n${documents.join(
      "\n\n"
    )}\n\nAnswer the following question:\n${result.query}`;

    const aiResult = this.aiClient.generateText({
      prompt,
      model: result.model,
      temperature: result.temperature,
      maxTokens: result.maxTokens,
      systemMessage: result.systemMessage,
    });

    return createSuccessResponse({
      answer: await aiResult,
      sources: documents,
      metadata:
        ragResults?.metadatas
          .flat()
          .filter((meta): meta is Record<string, any> => meta != null) ?? [],
    });
  }
}
