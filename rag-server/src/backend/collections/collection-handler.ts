import type { VectorDB } from "../vectorDB/types/vector-db";
import { CollectionRequestSchema } from "./collection-handler-types";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
} from "../../common/responses";

export class CollectionHandler {
  constructor(private vectorDB: VectorDB) {}

  async createCollection(request: Request): Promise<Response> {
    console.log("[CollectionHandler] Create collection request triggered");
    try {
      const body = await request.json();
      console.log("[CollectionHandler] Request body:", body);
      const validation = CollectionRequestSchema.safeParse(body);

      if (!validation.success) {
        console.log(
          "[CollectionHandler] Validation errors:",
          validation.error.issues
        );
        return createBadRequestResponse(
          validation.error.issues.map((e) => e.message).join(", ")
        );
      }

      const { collectionName } = validation.data;

      const exists = await this.vectorDB.collectionExists(collectionName);
      const collection = await this.vectorDB.addCollection(collectionName);
      console.log(
        `[CollectionHandler] Collection '${collectionName}' ${
          exists ? "already exists" : "created"
        }`
      );
      if (exists) {
        return createSuccessResponse(collection, 200);
      }

      return createSuccessResponse(collection, 201);
    } catch (error) {
      console.error("[CollectionHandler] Create collection failed:", error);
      return createInternalErrorResponse(
        "Failed to create collection",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  async getCollection(request: Request): Promise<Response> {
    console.log("[CollectionHandler] Get collection request triggered");
    try {
      const url = new URL(request.url);
      const collectionName = url.searchParams.get("collectionName");
      console.log("[CollectionHandler] Collection name:", collectionName);

      if (!collectionName || collectionName.trim() === "") {
        return createBadRequestResponse("Collection name is required");
      }

      let exists = await this.vectorDB.collectionExists(collectionName);
      if (!exists) {
        return createNotFoundResponse("Collection not found");
      }

      const collection = await this.vectorDB.getCollection(collectionName);
      console.log(
        `[CollectionHandler] Collection '${collectionName}' retrieved successfully`
      );
      return createSuccessResponse(collection);
    } catch (error) {
      console.error("[CollectionHandler] Get collection failed:", error);
      return createInternalErrorResponse(
        "Failed to get collection",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  async deleteCollection(request: Request): Promise<Response> {
    console.log("[CollectionHandler] Delete collection request triggered");
    try {
      const body = await request.json();
      console.log("[CollectionHandler] Request body:", body);
      const validation = CollectionRequestSchema.safeParse(body);

      if (!validation.success) {
        return createBadRequestResponse(
          validation.error.issues.map((e) => e.message).join(", ")
        );
      }

      const { collectionName } = validation.data;

      await this.vectorDB.deleteCollection(collectionName);
      console.log(
        `[CollectionHandler] Collection '${collectionName}' deleted successfully`
      );
      return createSuccessResponse({ message: "Collection deleted" });
    } catch (error) {
      console.error("[CollectionHandler] Delete collection failed:", error);
      return createInternalErrorResponse(
        "Failed to delete collection",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }
}
