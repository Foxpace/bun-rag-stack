import z from "zod";

export interface AIRequest {
  prompt: string;
  model?: string;
  systemMessage?: string;
  temperature?: number;
  maxTokens?: number;
}

export const RAGRequestSchema = z.object({
  query: z.string().trim().normalize().min(1, "Query cannot be empty"),
  collection: z.string().trim().min(1, "Collection cannot be empty"),
  dbResultsCount: z.number().int().positive().optional(),
  model: z.string().trim().min(1).optional(),
  temperature: z.number().min(0).max(1).optional(),
  maxTokens: z.number().int().positive().optional(),
  systemMessage: z.string().trim().min(1).optional(),
});

export interface RAGResponse {
  answer: string;
  sources: string[];
  metadata: Record<string, any>;
}
