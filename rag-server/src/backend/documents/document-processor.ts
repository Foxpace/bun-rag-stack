import crypto from "crypto";
import type { VectorDB } from "../vectorDB/types/vector-db";
import type { Document } from "./document-types";
import {
  DocumentProcessRequestSchema,
  DocumentDeleteRequestSchema,
} from "./document-types";
import { TextSplitterFactory } from "./text-splitter-strategy";
import {
  createSuccessResponse,
  createBadRequestResponse,
  createInternalErrorResponse,
  createNotFoundResponse,
} from "../../common/responses";

export class DocumentProcessor {
  constructor(private vectorDB: VectorDB) {}

  async addDocumentsToCollection(request: Request): Promise<Response> {
    console.log("[DocumentProcessor] Add documents request triggered");
    try {
      const body = await request.json();
      const validation = DocumentProcessRequestSchema.safeParse(body);

      if (!validation.success) {
        return createBadRequestResponse(
          validation.error.issues.map((e) => e.message).join(", ")
        );
      }

      const {
        collection,
        documents,
        filenames,
        metadata,
        splitterType,
        chunkSize,
        overlap,
      } = validation.data;

      const collectionExists = await this.vectorDB.collectionExists(collection);
      if (!collectionExists) {
        return createNotFoundResponse("Collection not found");
      }

      const collectionObj = await this.vectorDB.getCollection(collection);
      if (!collectionObj) {
        return createNotFoundResponse("Collection not found");
      }

      const splitter = TextSplitterFactory.createSplitter(
        splitterType,
        chunkSize,
        overlap
      );

      const processedDocuments: Document[] = [];
      for (let i = 0; i < documents.length; i++) {
        const document = documents[i];
        const filename = filenames[i];
        const meta = metadata[i];

        if (!document) {
          continue;
        }

        if (!filename) {
          continue;
        }

        // removal of special chars and extension
        const safeFilename = filename
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "_");

        const chunks = await splitter.split(document, filename);
        for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
          const chunk = chunks[chunkIndex];
          if (!chunk) {
            continue;
          }
          const uuid = crypto.randomUUID();
          processedDocuments.push({
            id: `${safeFilename}_chunk_${chunkIndex}_${uuid.slice(0, 7)}`,
            content: chunk,
            metadata: {
              ...meta,
              filename: filename,
              sourceDocumentIndex: i,
              chunkIndex: chunkIndex,
              totalChunks: chunks.length,
            },
          });
        }
      }

      // Add documents in batches of 100
      const batchSize = 100;
      console.log(
        `[DocumentProcessor] Adding ${processedDocuments.length} chunks in batches of ${batchSize}`
      );
      for (let i = 0; i < processedDocuments.length; i += batchSize) {
        const batch = processedDocuments.slice(i, i + batchSize);
        await collectionObj.addDocuments(batch);
        console.log(
          `[DocumentProcessor] Added batch ${
            Math.floor(i / batchSize) + 1
          }/${Math.ceil(processedDocuments.length / batchSize)} (${
            batch.length
          } chunks)`
        );
      }

      console.log(
        `[DocumentProcessor] Successfully added ${processedDocuments.length} chunks from ${documents.length} documents`
      );
      return createSuccessResponse(
        {
          message: "Documents processed and added successfully",
          totalDocuments: documents.length,
          totalChunks: processedDocuments.length,
          ids: processedDocuments.map((doc) => doc.id),
        },
        201
      );
    } catch (error) {
      console.error("[DocumentProcessor] Add documents failed:", error);
      return createInternalErrorResponse(
        "Failed to process documents",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  async deleteDocumentsFromCollection(request: Request): Promise<Response> {
    console.log("[DocumentProcessor] Delete documents request triggered");
    try {
      const body = await request.json();
      const validation = DocumentDeleteRequestSchema.safeParse(body);

      if (!validation.success) {
        return createBadRequestResponse(
          validation.error.issues.map((e) => e.message).join(", ")
        );
      }

      const { collection, ids } = validation.data;
      const collectionExists = await this.vectorDB.collectionExists(collection);
      if (!collectionExists) {
        return createNotFoundResponse("Collection not found");
      }

      const collectionObj = await this.vectorDB.getCollection(collection);
      if (!collectionObj) {
        return createNotFoundResponse("Collection not found");
      }

      await collectionObj.deleteDocuments(ids);

      console.log(
        `[DocumentProcessor] Successfully deleted ${ids.length} documents`
      );
      return createSuccessResponse({
        message: "Documents deleted successfully",
        deletedCount: ids.length,
      });
    } catch (error) {
      console.error("[DocumentProcessor] Delete documents failed:", error);
      return createInternalErrorResponse(
        "Failed to delete documents",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }
}
