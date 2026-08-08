import { serve } from "bun";
import index from "./index.html";
import { createDocumentRoutes } from "./backend/documents/routes";
import { createCollectionRoutes } from "./backend/collections/routes";
import { createQueryRoutes } from "./backend/query/routes";
import { createClientRoutes } from "./backend/client/routes";
import { createRAGRoutes } from "./backend/rag/routes";
import { ChromaDB } from "./backend/vectorDB/chroma/chroma-db";
import { OpenAICompatibleClient } from "./backend/rag/ai/openai-compatible-client";
import { ChromaClient } from "chromadb";

const parsePort = (value: string | undefined, fallback: number): number => {
  const port = Number(value ?? fallback);
  return Number.isInteger(port) && port > 0 && port <= 65_535 ? port : fallback;
};

const client = new ChromaClient({
  host: process.env.CHROMA_HOST || "localhost",
  port: parsePort(process.env.CHROMA_PORT, 8000),
});
const vectorDB = new ChromaDB(client);
const aiClient = new OpenAICompatibleClient();

const documentRoutes = createDocumentRoutes(vectorDB);
const collectionRoutes = createCollectionRoutes(vectorDB);
const queryRoutes = createQueryRoutes(vectorDB);
const clientRoutes = createClientRoutes(vectorDB);
const ragRoutes = createRAGRoutes(vectorDB, aiClient);

const server = serve({
  port: parsePort(process.env.PORT, 3000),
  routes: {
    "/*": index,
    ...documentRoutes,
    ...collectionRoutes,
    ...queryRoutes,
    ...clientRoutes,
    ...ragRoutes,
    "/api/*": Response.json({ message: "Not found" }, { status: 404 }),
  },
  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`Server running at ${server.url}`);
