import { z } from "zod";
import type { Metadata } from "chromadb";

const MetadataValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export enum SplitterType {
  recursiveSplitter = "recursiveSplitter",
  semantics = "semantics",
  lengthBased = "lengthBased",
  smart = "smart",
}

export const DocumentProcessRequestSchema = z
  .object({
    collection: z.string().min(1, "Collection name is required"),
    documents: z.array(z.string()).min(1, "Documents array cannot be empty"),
    filenames: z.array(z.string()).min(1, "Filenames array cannot be empty"),
    metadata: z.array(z.record(z.string(), MetadataValueSchema)),
    splitterType: z.enum(SplitterType),
    overlap: z.number().min(0, "Overlap must be non-negative"),
    chunkSize: z.number().positive("Chunk size must be positive"),
  })
  .refine((data) => data.filenames.length === data.documents.length, {
    message: "Filenames array must match documents array length",
    path: ["filenames"],
  })
  .refine((data) => data.metadata.length === data.documents.length, {
    message: "Metadata array must match documents array length",
    path: ["metadata"],
  })
  .refine((data) => data.overlap < data.chunkSize, {
    message: "Overlap must be smaller than chunk size",
    path: ["overlap"],
  });

export const DocumentDeleteRequestSchema = z.object({
  collection: z.string().min(1, "Collection name is required"),
  ids: z.array(z.string()).min(1, "Document IDs array cannot be empty"),
});

export type DocumentProcessRequest = z.infer<
  typeof DocumentProcessRequestSchema
>;
export type DocumentDeleteRequest = z.infer<typeof DocumentDeleteRequestSchema>;

export interface Document {
  id: string;
  content: string;
  metadata: Metadata;
}
