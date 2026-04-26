import time

from fastapi import APIRouter, HTTPException

from core.agent import run_agent
from models.schemas import ChatRequest, ChatResponse

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/", response_model=ChatResponse)
async def chat(request: ChatRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    start = time.perf_counter()
    try:
        answer, citations, confidence = run_agent(request.question, request.history)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    latency_ms = round((time.perf_counter() - start) * 1000, 1)

    refused = answer.startswith("I could not find") or confidence == 0.0

    return ChatResponse(
        answer=answer,
        citations=citations,
        confidence=confidence,
        refused=refused,
        latency_ms=latency_ms,
    )
