import type { DocumentProcessRequest } from "./document-types";

export class DocumentProcessor {
  async processDocumentRequest(request: Request) {
    const documentRequest: DocumentProcessRequest = await request.json();

    return Response.json({ message: "Documents received" });
  }
}
