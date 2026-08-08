import {
  createBadRequestResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
  createSuccessResponse,
} from "@/common/responses";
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
    try {
      const body = await request.json();
      const validation = RAGRequestSchema.safeParse(body);

      if (!validation.success) {
        return createBadRequestResponse(
          validation.error.issues.map((issue) => issue.message).join(", ")
        );
      }

      const result = validation.data;
      const collection = await this.vectorDB.getCollection(result.collection);
      if (!collection) {
        return createNotFoundResponse("Collection not found");
      }

      const ragResults = await collection.query({
        queryTexts: [result.query],
        nResults: result.dbResultsCount ?? 5,
      });
      const ids = ragResults?.ids[0] ?? [];
      const documents = ragResults?.documents[0] ?? [];
      const metadatas = ragResults?.metadatas[0] ?? [];
      const distances = ragResults?.distances?.[0] ?? [];
      const sources = ids.flatMap((id, index) => {
        const content = documents[index];
        if (!id || !content) return [];
        const distance = distances[index];
        return [{
          id,
          content,
          metadata: metadatas[index] ?? {},
          ...(distance == null ? {} : { distance }),
        }];
      });

      if (sources.length === 0) {
        return createSuccessResponse({
          answer: "No relevant documents found.",
          sources: [],
        });
      }

      const prompt = `Use only the following context to answer the question. If the context is insufficient, say so.\n\nContext:\n${sources
        .map((source, index) => `[${index + 1}] ${source.content}`)
        .join("\n\n")}\n\nQuestion: ${result.query}`;

      const answer = await this.aiClient.generateText({
        prompt,
        model: result.model,
        temperature: result.temperature,
        maxTokens: result.maxTokens,
        systemMessage: result.systemMessage,
      });

      return createSuccessResponse({ answer, sources });
    } catch (error) {
      console.error("[RAGClient] Query failed:", error);
      return createInternalErrorResponse(
        "Failed to process RAG query",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }
}
