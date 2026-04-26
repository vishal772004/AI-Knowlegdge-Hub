from config import settings
from models.schemas import Citation


def compute_confidence(citations: list[Citation]) -> float:
    if not citations:
        return 0.0
    top_scores = [c.relevance_score for c in citations[:3]]
    return round(sum(top_scores) / len(top_scores), 4)


def should_refuse(citations: list[Citation], confidence: float) -> bool:
    if not citations:
        return True
    return confidence < settings.confidence_threshold


REFUSAL_MESSAGE = (
    "I could not find relevant information in the uploaded documents to answer your question. "
    "Please upload relevant documents or rephrase your query."
)
