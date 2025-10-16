import chromadb
from chromadb.types import Metadata
from typing import Dict, List

from tqdm import tqdm

from chunking import Chunk


def delete_chroma_collection(name: str = "documents") -> None:
    client = chromadb.PersistentClient()
    if name in client.list_collections():
        client.delete_collection(name)
        print(f"Collection '{name}' deleted.")
    else:
        print(f"Collection '{name}' does not exist.")


def feed_chroma_db(chunks: Dict[str, List[Chunk]]) -> chromadb.Collection:
    client = chromadb.PersistentClient()
    collection = client.get_or_create_collection(name="documents")

    ids = []
    documents = []
    metadatas = []
    for file_chunks in chunks.values():
        documents_part = [chunk.content for chunk in file_chunks]
        ids_part = [chunk.id for chunk in file_chunks]
        metadatas_part: List[Metadata] = [
            {
                "file_path": chunk.file_path,
                "file_name": chunk.file_name,
                "chunk_id": chunk.id,
                "mime_type": chunk.mime_type,
                "size_kb": chunk.size_kb,
            }
            for chunk in file_chunks
        ]
        documents.extend(documents_part)
        ids.extend(ids_part)
        metadatas.extend(metadatas_part)

    # max batch limit is 5416
    batch_size = 5000
    for i in tqdm(range(0, len(documents), batch_size)):
        batch_end = min(i + batch_size, len(documents))
        collection.add(
            documents=documents[i:batch_end],
            metadatas=metadatas[i:batch_end],
            ids=ids[i:batch_end],
        )
        print(f"Added batch {i // batch_size + 1}: {batch_end - i} documents")

    return collection


def query_chroma_db(query: str, n_results: int = 5) -> List[str]:
    client = chromadb.PersistentClient()
    collection = client.get_or_create_collection(name="documents")
    results: chromadb.QueryResult = collection.query(
        query_texts=[query], n_results=n_results
    )

    # Extract documents from QueryResult and flatten to list of strings
    if results["documents"] and len(results["documents"]) > 0:
        # results["documents"] is List[List[Document]], we want the first list
        return [doc for doc in results["documents"][0] if doc is not None]
    return []
