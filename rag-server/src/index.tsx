import { serve } from "bun";
import index from "./index.html";
import { documentRoutes } from "./backend/documents/routes";
import { collectionRoutes } from "./backend/collections/routes";

const server = serve({
  routes: {
    "/*": index,
    "/api/document": documentRoutes,
    "/api/collections": collectionRoutes,
  },
  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`Server running at ${server.url}`);
