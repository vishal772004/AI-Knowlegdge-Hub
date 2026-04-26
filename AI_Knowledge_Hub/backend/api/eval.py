import time
from statistics import mean

from fastapi import APIRouter, HTTPException

from core.agent import run_agent
from core.retrieval import retrieve
from models.schemas import EvalRequest, EvalResult, EvalHistory

router = APIRouter(prefix="/eval", tags=["eval"])

_eval_history: list[EvalResult] = []


def _faithfulness_score(answer: str, chunks: list[str]) -> float:
    """Heuristic: fraction of answer sentences grounded in retrieved chunks."""
    if not chunks or not answer:
        return 0.0
    context = " ".join(chunks).lower()
    sentences = [s.strip() for s in answer.split(".") if len(s.strip()) > 10]
    if not sentences:
        return 0.0
    grounded = sum(
        1 for s in sentences
        if any(word in context for word in s.lower().split() if len(word) > 4)
    )
    return round(grounded / len(sentences), 4)


def _answer_relevancy(question: str, answer: str) -> float:
    """Heuristic: keyword overlap between question and answer."""
    q_words = set(question.lower().split())
    a_words = set(answer.lower().split())
    overlap = q_words & a_words
    return round(len(overlap) / max(len(q_words), 1), 4)


def _context_recall(ground_truth: str, chunks: list[str]) -> float:
    """Heuristic: how much of the ground truth is covered by retrieved chunks."""
    if not chunks or not ground_truth:
        return 0.0
    context = " ".join(chunks).lower()
    gt_words = [w for w in ground_truth.lower().split() if len(w) > 4]
    if not gt_words:
        return 0.0
    found = sum(1 for w in gt_words if w in context)
    return round(found / len(gt_words), 4)


@router.post("/run", response_model=EvalResult)
async def run_eval(request: EvalRequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    start = time.perf_counter()
    answer, citations, _ = run_agent(request.question, [])
    latency_ms = round((time.perf_counter() - start) * 1000, 1)

    chunks = [c.chunk_text for c in citations]

    result = EvalResult(
        question=request.question,
        answer=answer,
        faithfulness=_faithfulness_score(answer, chunks),
        answer_relevancy=_answer_relevancy(request.question, answer),
        context_recall=_context_recall(request.ground_truth, chunks),
        latency_ms=latency_ms,
    )
    _eval_history.append(result)
    return result


@router.get("/history", response_model=EvalHistory)
async def get_history():
    if not _eval_history:
        return EvalHistory(results=[], avg_faithfulness=0, avg_relevancy=0, avg_context_recall=0)
    return EvalHistory(
        results=_eval_history,
        avg_faithfulness=round(mean(r.faithfulness for r in _eval_history), 4),
        avg_relevancy=round(mean(r.answer_relevancy for r in _eval_history), 4),
        avg_context_recall=round(mean(r.context_recall for r in _eval_history), 4),
    )


@router.delete("/history")
async def clear_history():
    _eval_history.clear()
    return {"cleared": True}
