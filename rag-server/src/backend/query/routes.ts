import { QueryProcessor } from "./query-processor";
import type { VectorDB } from "../vectorDB/types/vector-db";

export const createQueryRoutes = (vectorDB: VectorDB) => {
  const processor = new QueryProcessor(vectorDB);

  return {
    "/api/query": {
      POST: processor.queryDocumentsInCollection.bind(processor),
    },
  };
};
