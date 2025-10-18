import { CollectionHandler } from "./collection-handler";
import type { VectorDB } from "../vectorDB/types/vector-db";

export const createCollectionRoutes = (vectorDB: VectorDB) => {
  const collectionHandler = new CollectionHandler(vectorDB);

  return {
    "/api/collections": {
      GET: collectionHandler.getCollection,
      POST: collectionHandler.createCollection,
      DELETE: collectionHandler.deleteCollection,
    },
  };
};
