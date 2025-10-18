import { DocumentProcessor } from "./document-processor";

const processor = new DocumentProcessor();

export const documentRoutes = {
  POST: processor.processDocumentRequest,
};
