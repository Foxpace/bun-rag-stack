import { z } from "zod";

export const QueryRequestSchema = z.object({
  collection: z.string().min(1, "Collection name is required"),
  queryTexts: z
    .array(z.string())
    .min(1, "Query texts array cannot be empty")
    .max(10, "Maximum 10 query texts allowed"),
  nResults: z
    .number()
    .positive("Number of results must be positive")
    .optional()
    .default(10),
  where: z.record(z.string(), z.any()).optional(),
  whereDocument: z.record(z.string(), z.any()).optional(),
});

export type QueryRequest = z.infer<typeof QueryRequestSchema>;

export interface QueryResult {
  id: string;
  content: string;
  metadata: Record<string, any>;
  distance?: number;
}

export interface QueryResponse {
  results: QueryResult[][];
  queryTexts: string[];
  totalResults: number;
}
