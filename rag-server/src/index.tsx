import { serve } from "bun";
import index from "./index.html";
import { createDocumentRoutes } from "./backend/documents/routes";
import { createCollectionRoutes } from "./backend/collections/routes";
import { createQueryRoutes } from "./backend/query/routes";
import { createClientRoutes } from "./backend/client/routes";
import { ChromaDB } from "./backend/vectorDB/chroma/chroma-db";
import { ChromaClient } from "chromadb";

const client = new ChromaClient({
  host: "localhost",
  port: 8000,
});
const vectorDB = new ChromaDB(client);

const documentRoutes = createDocumentRoutes(vectorDB);
const collectionRoutes = createCollectionRoutes(vectorDB);
const queryRoutes = createQueryRoutes(vectorDB);
const clientRoutes = createClientRoutes(vectorDB);

const server = serve({
  routes: {
    "/*": index,
    ...documentRoutes,
    ...collectionRoutes,
    ...queryRoutes,
    ...clientRoutes,
    "/api/*": Response.json({ message: "Not found" }, { status: 404 }),
  },
  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`Server running at ${server.url}`);
