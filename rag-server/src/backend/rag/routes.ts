import type { VectorDB } from "../vectorDB/types/vector-db";
import type { AIClient } from "./ai/ai-client";
import { RAGClient } from "./rag-client";

export const createRAGRoutes = (vectorDB: VectorDB, aiClient: AIClient) => {
  const ragClient = new RAGClient(aiClient, vectorDB);
  return {
    "/api/rag": {
      POST: ragClient.processQuery.bind(ragClient),
    },
  };
};
