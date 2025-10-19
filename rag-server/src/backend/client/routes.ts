import { ClientHandler } from "./client-handler";
import type { VectorDB } from "../vectorDB/types/vector-db";

export const createClientRoutes = (vectorDB: VectorDB) => {
  const clientHandler = new ClientHandler(vectorDB);

  return {
    "/api/client/heartbeat": {
      GET: clientHandler.heartbeat.bind(clientHandler),
    },
    "/api/client/reset": {
      POST: clientHandler.reset.bind(clientHandler),
    },
  };
};
