import { z } from "zod";

export const CollectionRequestSchema = z.object({
  collectionName: z.string().min(1, "Collection name is required"),
});

export type CollectionRequest = z.infer<typeof CollectionRequestSchema>;
