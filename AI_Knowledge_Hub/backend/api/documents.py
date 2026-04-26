import os
import shutil
from pathlib import Path
from datetime import datetime, timezone

from fastapi import APIRouter, UploadFile, File, HTTPException

from config import settings
from core.ingestion import ingest_document
from core.embeddings import embed_texts
from db.vector_store import vector_store
from models.schemas import DocumentMeta

router = APIRouter(prefix="/documents", tags=["documents"])

# In-memory registry (keyed by doc_id)
_doc_registry: dict[str, DocumentMeta] = {}


@router.post("/upload", response_model=DocumentMeta)
async def upload_document(file: UploadFile = File(...)):
    suffix = Path(file.filename).suffix.lower()
    if suffix not in {".pdf", ".docx", ".txt"}:
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, and TXT files are supported.")

    save_path = os.path.join(settings.upload_dir, file.filename)
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        meta, chunks, metadatas = ingest_document(save_path, file.filename)
        embeddings = embed_texts(chunks)
        vector_store.add_chunks(
            doc_id=meta.id,
            chunks=chunks,
            embeddings=embeddings,
            metadatas=metadatas,
        )
        _doc_registry[meta.id] = meta
        return meta
    except Exception as e:
        os.remove(save_path)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/", response_model=list[DocumentMeta])
async def list_documents():
    return list(_doc_registry.values())


@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    if doc_id not in _doc_registry:
        raise HTTPException(status_code=404, detail="Document not found.")
    meta = _doc_registry.pop(doc_id)
    vector_store.delete_document(doc_id)
    save_path = os.path.join(settings.upload_dir, meta.filename)
    if os.path.exists(save_path):
        os.remove(save_path)
    return {"deleted": doc_id}
