import { ChromaDB } from "../vectorDB/chroma/chroma-db";
import { ChromaClient } from "chromadb";
import { CollectionHandler } from "./collection-handler";

const client = new ChromaClient();
const vectorDB = new ChromaDB(client);
const collectionHandler = new CollectionHandler(vectorDB);

export const collectionRoutes = {
  POST: (request: Request) => collectionHandler.handlePost(request),
  GET: (request: Request) => collectionHandler.handleGet(request),
  DELETE: (request: Request) => collectionHandler.handleDelete(request),
};
