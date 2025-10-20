import { ChromaClient } from "chromadb";
import { VectorCollection } from "../types/vector-collection";
import { VectorDB } from "../types/vector-db";
import { ChromaCollection } from "./chroma-collection";
import type { HeartbeatResponse } from "@/backend/client/client-handler-types";
import { HeartbeatResponseSchema } from "@/backend/client/client-handler-types";

export class ChromaDB extends VectorDB {
  constructor(private db: ChromaClient) {
    super();
  }

  override async collectionExists(name: string): Promise<boolean> {
    try {
      await this.db.getCollection({ name });
      return true;
    } catch (error) {
      return false;
    }
  }

  override async addCollection(name: string): Promise<VectorCollection> {
    const collection = await this.db.getOrCreateCollection({ name });
    return new ChromaCollection(collection);
  }
  override deleteCollection(name: string): Promise<void> {
    return this.db.deleteCollection({ name });
  }
  override async getCollection(name: string): Promise<VectorCollection | null> {
    const collection = await this.db.getCollection({ name });
    if (!collection) {
      return null;
    }
    return new ChromaCollection(collection);
  }

  override async heartbeat(): Promise<HeartbeatResponse> {
    const heartbeat = await this.db.heartbeat();
    return { heartbeat: heartbeat };
  }

  override async reset(): Promise<void> {
    try {
      return await this.db.reset();
    } catch (error) {
      // Handle 403 Forbidden errors gracefully
      if (error instanceof Error && error.message.includes("permission")) {
        throw new Error(
          "ChromaDB reset is disabled. This operation requires ChromaDB to be running in development mode without authentication restrictions. " +
            "To enable reset, ensure your ChromaDB instance allows this operation or manually delete collections instead."
        );
      }
      throw error;
    }
  }
}
