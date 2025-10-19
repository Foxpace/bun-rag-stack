import type { VectorDB } from "../vectorDB/types/vector-db";
import { QueryRequestSchema } from "./query-types";
import type { QueryResponse, QueryResult } from "./query-types";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
} from "../common/responses";

export class QueryProcessor {
  constructor(private vectorDB: VectorDB) {}

  async queryDocumentsInCollection(request: Request): Promise<Response> {
    console.log("[QueryProcessor] Query documents request triggered");
    try {
      const body = await request.json();
      const validation = QueryRequestSchema.safeParse(body);

      if (!validation.success) {
        return createBadRequestResponse(
          validation.error.issues.map((e) => e.message).join(", ")
        );
      }

      const { collection, queryTexts, nResults, where, whereDocument } =
        validation.data;

      const collectionObj = await this.vectorDB.getCollection(collection);
      if (!collectionObj) {
        return createNotFoundResponse("Collection not found");
      }

      const queryResults = await collectionObj.query({
        queryTexts,
        nResults,
        where,
        whereDocument,
      });

      if (!queryResults) {
        return createSuccessResponse({
          results: [],
          queryTexts,
          totalResults: 0,
        });
      }

      // Transform the results into a more user-friendly format
      const formattedResults: QueryResult[][] = [];
      let totalResults = 0;

      for (let i = 0; i < queryTexts.length; i++) {
        const queryResult: QueryResult[] = [];

        const idsForQuery = queryResults.ids[i];
        if (idsForQuery) {
          for (let j = 0; j < idsForQuery.length; j++) {
            const id = idsForQuery[j];
            if (id !== undefined && id !== null) {
              const distance = queryResults.distances?.[i]?.[j];
              queryResult.push({
                id,
                content: queryResults.documents[i]?.[j] || "",
                metadata: queryResults.metadatas[i]?.[j] || {},
                distance:
                  distance !== null && distance !== undefined
                    ? distance
                    : undefined,
              });
              totalResults++;
            }
          }
        }

        formattedResults.push(queryResult);
      }

      console.log(
        `[QueryProcessor] Query completed: ${totalResults} total results for ${queryTexts.length} queries`
      );
      return createSuccessResponse({
        results: formattedResults,
        queryTexts,
        totalResults,
      });
    } catch (error) {
      console.error("[QueryProcessor] Query documents failed:", error);
      return createInternalErrorResponse(
        "Failed to query documents",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }
}
