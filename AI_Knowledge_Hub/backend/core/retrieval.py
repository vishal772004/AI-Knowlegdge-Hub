from config import settings
from core.embeddings import embed_query
from db.vector_store import vector_store
from models.schemas import Citation


def retrieve(question: str, top_k: int | None = None) -> list[Citation]:
    k = top_k or settings.retrieval_top_k
    query_vec = embed_query(question)
    results = vector_store.query(embedding=query_vec, top_k=k)

    citations: list[Citation] = []
    docs = results.get("documents", [[]])[0]
    metas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    for doc, meta, dist in zip(docs, metas, distances):
        relevance = float(1 - dist)  # cosine distance → similarity
        citations.append(
            Citation(
                document_id=meta.get("doc_id", ""),
                filename=meta.get("filename", ""),
                chunk_text=doc,
                relevance_score=round(relevance, 4),
                page=meta.get("chunk_index"),
            )
        )

    citations.sort(key=lambda c: c.relevance_score, reverse=True)
    return citations
