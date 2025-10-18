import type { Document } from "../../documents/document-types";

export abstract class VectorCollection {
  abstract addDocuments(documents: Document[]): Promise<void>;
  abstract deleteDocuments(ids: string[]): Promise<void>;
  abstract getDocuments(ids: string[]): Promise<Document[] | null>;
}
