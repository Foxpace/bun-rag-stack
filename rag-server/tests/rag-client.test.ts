import { describe, expect, it } from "bun:test";
import { RAGClient } from "../src/backend/rag/rag-client";
import { AIClient } from "../src/backend/rag/ai/ai-client";
import { VectorCollection } from "../src/backend/vectorDB/types/vector-collection";
import { VectorDB } from "../src/backend/vectorDB/types/vector-db";
import type { AIRequest } from "../src/backend/rag/rag-types";
import type { Document } from "../src/backend/documents/document-types";
import type { HeartbeatResponse } from "../src/backend/client/client-handler-types";
import type { QueryParams, QueryResults } from "../src/backend/vectorDB/types/vector-collection";

class FakeCollection extends VectorCollection {
  constructor(private readonly result: QueryResults | null) {
    super();
  }

  addDocuments(_documents: Document[]): Promise<void> {
    return Promise.resolve();
  }

  deleteDocuments(_ids: string[]): Promise<void> {
    return Promise.resolve();
  }

  getDocuments(_ids: string[]): Promise<Document[] | null> {
    return Promise.resolve(null);
  }

  query(_params: QueryParams): Promise<QueryResults | null> {
    return Promise.resolve(this.result);
  }
}

class FakeDB extends VectorDB {
  constructor(private readonly collection: VectorCollection | null) {
    super();
  }

  collectionExists(_name: string): Promise<boolean> {
    return Promise.resolve(this.collection !== null);
  }

  addCollection(): Promise<VectorCollection> {
    throw new Error("Not implemented");
  }

  deleteCollection(): Promise<void> {
    return Promise.resolve();
  }

  getCollection(): Promise<VectorCollection | null> {
    return Promise.resolve(this.collection);
  }

  heartbeat(): Promise<HeartbeatResponse> {
    return Promise.resolve({ heartbeat: 1 });
  }

  reset(): Promise<void> {
    return Promise.resolve();
  }
}

class FakeAI extends AIClient {
  request?: AIRequest;

  async generateText(request: AIRequest): Promise<string> {
    this.request = request;
    return "Grounded answer";
  }
}

const request = (body: unknown) =>
  new Request("http://localhost/api/rag", {
    method: "POST",
    body: JSON.stringify(body),
  });

describe("RAGClient", () => {
  it("rejects malformed requests with a 400 response", async () => {
    const response = await new RAGClient(new FakeAI(), new FakeDB(null)).processQuery(
      request({ collection: "docs", query: "" })
    );

    expect(response.status).toBe(400);
  });

  it("returns 404 when the requested collection is absent", async () => {
    const response = await new RAGClient(new FakeAI(), new FakeDB(null)).processQuery(
      request({ collection: "docs", query: "What is RAG?" })
    );

    expect(response.status).toBe(404);
  });

  it("does not call the model when retrieval returns no usable documents", async () => {
    const ai = new FakeAI();
    const response = await new RAGClient(
      ai,
      new FakeDB(new FakeCollection({ ids: [[]], documents: [[]], metadatas: [[]] }))
    ).processQuery(request({ collection: "docs", query: "What is RAG?" }));

    expect(response.status).toBe(200);
    expect(ai.request).toBeUndefined();
    expect((await response.json()).data.answer).toBe("No relevant documents found.");
  });

  it("grounds the model prompt and returns source identifiers and metadata", async () => {
    const ai = new FakeAI();
    const response = await new RAGClient(
      ai,
      new FakeDB(
        new FakeCollection({
          ids: [["chunk-1"]],
          documents: [["RAG retrieves relevant context before generation."]],
          metadatas: [[{ filename: "guide.md" }]],
          distances: [[0.12]],
        })
      )
    ).processQuery(request({ collection: "docs", query: "What is RAG?" }));

    const body = await response.json();
    expect(response.status).toBe(200);
    expect(ai.request?.prompt).toContain("Use only the following context");
    expect(body.data.sources).toEqual([
      {
        id: "chunk-1",
        content: "RAG retrieves relevant context before generation.",
        metadata: { filename: "guide.md" },
        distance: 0.12,
      },
    ]);
  });
});
