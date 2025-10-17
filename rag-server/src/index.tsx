import { serve } from "bun";
import index from "./index.html";
import { documentRoutes } from "./backend/documents/routes";

const server = serve({
  routes: {
    "/*": index,
    "/document": documentRoutes,
  },
  development: process.env.NODE_ENV !== "production" && {
    hmr: true,
    console: true,
  },
});

console.log(`Server running at ${server.url}`);
