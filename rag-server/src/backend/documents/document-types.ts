export enum SplitterType {
  RecursiveSplitter = "recursivesplitter",
  Semantics = "semantics",
  LengthBased = "lengthbased",
  TextStructureBased = "textstructurebased",
}

export interface DocumentProcessRequest {
  collection: string;
  documents: string[];
  metadata: Record<string, any>[];
  splitterType: SplitterType;
  overlap: number;
  chunkSize: number;
}

export interface Document {
  id: string;
  content: string;
  metadata: Record<string, any>;
}
