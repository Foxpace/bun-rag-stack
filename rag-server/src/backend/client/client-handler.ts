import type { VectorDB } from "../vectorDB/types/vector-db";
import {
  createSuccessResponse,
  createInternalErrorResponse,
} from "../common/responses";

export class ClientHandler {
  constructor(private vectorDB: VectorDB) {}

  async heartbeat(): Promise<Response> {
    try {
      const result = await this.vectorDB.heartbeat();
      return createSuccessResponse(result);
    } catch (error) {
      return createInternalErrorResponse(
        `Failed to get heartbeat: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async reset(): Promise<Response> {
    try {
      await this.vectorDB.reset();
      return createSuccessResponse({ success: true });
    } catch (error) {
      return createInternalErrorResponse(
        `Failed to reset database: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
}
