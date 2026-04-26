import chromadb
from chromadb.config import Settings as ChromaSettings
from config import settings


class VectorStore:
    def __init__(self):
        self._client = chromadb.PersistentClient(
            path=settings.chroma_persist_dir,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self._collection = self._client.get_or_create_collection(
            name="knowledge_base",
            metadata={"hnsw:space": "cosine"},
        )

    def add_chunks(
        self,
        doc_id: str,
        chunks: list[str],
        embeddings: list[list[float]],
        metadatas: list[dict],
    ) -> None:
        ids = [f"{doc_id}_{i}" for i in range(len(chunks))]
        self._collection.add(
            ids=ids,
            documents=chunks,
            embeddings=embeddings,
            metadatas=metadatas,
        )

    def query(
        self, embedding: list[float], top_k: int = 5
    ) -> dict:
        return self._collection.query(
            query_embeddings=[embedding],
            n_results=top_k,
            include=["documents", "metadatas", "distances"],
        )

    def delete_document(self, doc_id: str) -> None:
        existing = self._collection.get(where={"doc_id": doc_id})
        if existing["ids"]:
            self._collection.delete(ids=existing["ids"])

    def list_documents(self) -> list[dict]:
        result = self._collection.get(include=["metadatas"])
        seen = {}
        for meta in result["metadatas"]:
            doc_id = meta.get("doc_id")
            if doc_id and doc_id not in seen:
                seen[doc_id] = meta
        return list(seen.values())

    def count_chunks(self, doc_id: str) -> int:
        result = self._collection.get(where={"doc_id": doc_id})
        return len(result["ids"])


vector_store = VectorStore()
