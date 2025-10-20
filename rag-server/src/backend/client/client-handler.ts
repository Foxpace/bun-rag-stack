import type { VectorDB } from "../vectorDB/types/vector-db";
import {
  createSuccessResponse,
  createInternalErrorResponse,
} from "../../common/responses";

export class ClientHandler {
  constructor(private vectorDB: VectorDB) {}

  async heartbeat(): Promise<Response> {
    console.log("[ClientHandler] Heartbeat request triggered");
    try {
      const result = await this.vectorDB.heartbeat();
      console.log("[ClientHandler] Heartbeat successful:", result);
      return createSuccessResponse(result);
    } catch (error) {
      console.error("[ClientHandler] Heartbeat failed:", error);
      return createInternalErrorResponse(
        `Failed to get heartbeat: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async reset(): Promise<Response> {
    console.log("[ClientHandler] Reset request triggered");
    try {
      await this.vectorDB.reset();
      console.log("[ClientHandler] Reset successful");
      return createSuccessResponse({ success: true });
    } catch (error) {
      console.error("[ClientHandler] Reset failed:", error);
      return createInternalErrorResponse(
        `Failed to reset database: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }
}
