import uuid
from pathlib import Path
from datetime import datetime, timezone

import fitz  # pymupdf
from docx import Document as DocxDocument
from langchain.text_splitter import RecursiveCharacterTextSplitter

from config import settings
from models.schemas import DocumentMeta


def _extract_text_pdf(path: str) -> tuple[str, int]:
    doc = fitz.open(path)
    pages = []
    for page in doc:
        pages.append(page.get_text())
    return "\n".join(pages), len(doc)


def _extract_text_docx(path: str) -> tuple[str, int]:
    doc = DocxDocument(path)
    text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    return text, 1


def _extract_text_txt(path: str) -> tuple[str, int]:
    text = Path(path).read_text(encoding="utf-8", errors="ignore")
    return text, 1


_EXTRACTORS = {
    ".pdf": _extract_text_pdf,
    ".docx": _extract_text_docx,
    ".txt": _extract_text_txt,
}


def ingest_document(file_path: str, filename: str) -> tuple[DocumentMeta, list[str], list[dict]]:
    suffix = Path(filename).suffix.lower()
    if suffix not in _EXTRACTORS:
        raise ValueError(f"Unsupported file type: {suffix}")

    doc_id = str(uuid.uuid4())
    raw_text, page_count = _EXTRACTORS[suffix](file_path)

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks = splitter.split_text(raw_text)

    metadatas = [
        {
            "doc_id": doc_id,
            "filename": filename,
            "file_type": suffix.lstrip("."),
            "chunk_index": i,
            "page_count": page_count,
        }
        for i in range(len(chunks))
    ]

    meta = DocumentMeta(
        id=doc_id,
        filename=filename,
        file_type=suffix.lstrip("."),
        chunk_count=len(chunks),
        uploaded_at=datetime.now(timezone.utc),
    )

    return meta, chunks, metadatas
