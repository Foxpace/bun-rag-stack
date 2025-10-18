import type { HeartbeatResponse } from "@/backend/client/client-handler-types";
import type { VectorCollection } from "./vector-collection";

export abstract class VectorDB {
  abstract collectionExists(name: string): Promise<boolean>;
  abstract addCollection(name: string): Promise<VectorCollection>;
  abstract deleteCollection(name: string): Promise<void>;
  abstract getCollection(name: string): Promise<VectorCollection | null>;
  abstract heartbeat(): Promise<HeartbeatResponse>;
  abstract reset(): Promise<void>;
}
