import { DocumentProcessor } from "./document-processor";
import type { VectorDB } from "../vectorDB/types/vector-db";

export const createDocumentRoutes = (vectorDB: VectorDB) => {
  const processor = new DocumentProcessor(vectorDB);

  return {
    "/api/document": {
      POST: processor.addDocumentsToCollection,
      DELETE: processor.deleteDocumentsFromCollection,
    },
  };
};
