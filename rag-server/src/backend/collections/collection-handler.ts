import type { VectorDB } from "../vectorDB/types/vector-db";
import type { CollectionRequest } from "./collection-handler-types";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
} from "../common/responses";

export class CollectionHandler {
  constructor(private vectorDB: VectorDB) {}

  async handlePost(request: Request): Promise<Response> {
    try {
      const body: CollectionRequest = await request.json();
      if (
        body.collectionName === undefined ||
        typeof body.collectionName !== "string"
      ) {
        return createBadRequestResponse("Collection name is required");
      }

      const exists = await this.vectorDB.collectionExists(body.collectionName);
      const collection = await this.vectorDB.addCollection(body.collectionName);
      if (exists) {
        return createSuccessResponse(collection, 200);
      }

      return createSuccessResponse(collection, 201);
    } catch (error) {
      return createInternalErrorResponse(
        "Failed to create collection",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  async handleGet(request: Request): Promise<Response> {
    try {
      const url = new URL(request.url);
      const collectionName = url.searchParams.get("collectionName");

      if (
        collectionName === null ||
        typeof collectionName !== "string" ||
        collectionName.trim() === ""
      ) {
        return createBadRequestResponse("Collection name is required");
      }

      let exists = await this.vectorDB.collectionExists(collectionName);
      if (!exists) {
        return createNotFoundResponse("Collection not found");
      }

      const collection = await this.vectorDB.getCollection(collectionName);
      return createSuccessResponse(collection);
    } catch (error) {
      return createInternalErrorResponse(
        "Failed to get collection",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  async handleDelete(request: Request): Promise<Response> {
    try {
      const body: CollectionRequest = await request.json();
      if (
        body.collectionName === undefined ||
        typeof body.collectionName !== "string"
      ) {
        return createBadRequestResponse("Collection name is required");
      }

      await this.vectorDB.deleteCollection(body.collectionName);
      return createSuccessResponse({ message: "Collection deleted" });
    } catch (error) {
      return createInternalErrorResponse(
        "Failed to delete collection",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }
}
