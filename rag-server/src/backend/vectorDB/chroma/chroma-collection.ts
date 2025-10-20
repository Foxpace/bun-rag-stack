import type { Collection } from "chromadb";
import type { Document } from "@/backend/documents/document-types";
import {
  VectorCollection,
  type QueryParams,
  type QueryResults,
} from "../types/vector-collection";

export class ChromaCollection extends VectorCollection {
  private collection: Collection;

  constructor(collection: Collection) {
    super();
    this.collection = collection;
  }

  override addDocuments(documents: Document[]): Promise<void> {
    const ids = documents.map((document) => document.id);
    const documentContents = documents.map((document) => document.content);
    const metadatas = documents.map((document) => document.metadata || {});

    return this.collection.add({
      ids: ids,
      documents: documentContents,
      metadatas: metadatas,
    });
  }

  override deleteDocuments(ids: string[]): Promise<void> {
    return this.collection.delete({
      ids: ids,
    });
  }

  override async getDocuments(ids: string[]): Promise<Document[] | null> {
    const receivedResult = await this.collection.get({
      ids: ids,
    });

    if (receivedResult.ids.length === 0) {
      return null;
    }

    const documentResults: Document[] = [];
    for (let i = 0; i < receivedResult.ids.length; i++) {
      const id = receivedResult.ids[i];
      if (id === undefined) {
        continue;
      }

      documentResults.push({
        id: id,
        content: receivedResult.documents[i] || "",
        metadata: receivedResult.metadatas[i] || {},
      });
    }

    return documentResults;
  }

  override async query(params: QueryParams): Promise<QueryResults | null> {
    const result = await this.collection.query({
      queryTexts: params.queryTexts,
      nResults: params.nResults,
      where: params.where,
    });

    if (!result || result.ids.length === 0) {
      return null;
    }

    return {
      ids: result.ids,
      documents: result.documents,
      metadatas: result.metadatas,
      distances: result.distances,
    };
  }
}
