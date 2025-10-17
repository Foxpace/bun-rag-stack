import type { DocumentProcessRequest } from "./document.types";

export async function processDocumentRequest(request: Request) {
  const documentRequest: DocumentProcessRequest = await request.json();

  return Response.json({ message: "Documents received" });
}
