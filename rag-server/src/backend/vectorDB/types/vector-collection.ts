import type { Document } from "../../documents/document-types";

export interface QueryParams {
  queryTexts: string[];
  nResults?: number;
  where?: Record<string, any>;
  whereDocument?: Record<string, any>;
}

export interface QueryResults {
  ids: (string | null)[][];
  documents: (string | null)[][];
  metadatas: (Record<string, any> | null)[][];
  distances?: (number | null)[][];
}

export abstract class VectorCollection {
  abstract addDocuments(documents: Document[]): Promise<void>;
  abstract deleteDocuments(ids: string[]): Promise<void>;
  abstract getDocuments(ids: string[]): Promise<Document[] | null>;
  abstract query(params: QueryParams): Promise<QueryResults | null>;
}
