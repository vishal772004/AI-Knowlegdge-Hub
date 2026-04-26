from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class DocumentMeta(BaseModel):
    id: str
    filename: str
    file_type: str
    chunk_count: int
    uploaded_at: datetime


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant"
    content: str


class Citation(BaseModel):
    document_id: str
    filename: str
    chunk_text: str
    relevance_score: float
    page: Optional[int] = None


class ChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    answer: str
    citations: list[Citation]
    confidence: float
    refused: bool = False
    latency_ms: float


class EvalRequest(BaseModel):
    question: str
    ground_truth: str


class EvalResult(BaseModel):
    question: str
    answer: str
    faithfulness: float
    answer_relevancy: float
    context_recall: float
    latency_ms: float


class EvalHistory(BaseModel):
    results: list[EvalResult]
    avg_faithfulness: float
    avg_relevancy: float
    avg_context_recall: float
