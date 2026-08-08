import { z } from "zod";
import type { Where } from "chromadb";

export const QueryRequestSchema = z.object({
  collection: z.string().min(1, "Collection name is required"),
  queryTexts: z
    .array(z.string())
    .min(1, "Query texts array cannot be empty")
    .max(10, "Maximum 10 query texts allowed"),
  nResults: z
    .number()
    .positive("Number of results must be positive")
    .max(100, "Number of results must not exceed 100")
    .optional()
    .default(10),
  where: z.custom<Where>().optional(),
});

export type QueryRequest = z.infer<typeof QueryRequestSchema>;

export interface QueryResult {
  id: string;
  content: string;
  metadata: Record<string, unknown>;
  distance?: number;
}

export interface QueryResponse {
  results: QueryResult[][];
  queryTexts: string[];
  totalResults: number;
}
