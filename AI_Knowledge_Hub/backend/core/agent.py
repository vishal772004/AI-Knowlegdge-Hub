import google.generativeai as genai
from google.generativeai.types import FunctionDeclaration, Tool, content_types

from config import settings
from core.retrieval import retrieve
from core.guardrails import compute_confidence, should_refuse, REFUSAL_MESSAGE
from models.schemas import ChatMessage, Citation

genai.configure(api_key=settings.gemini_api_key)

SYSTEM_PROMPT = (
    "You are an Enterprise Knowledge Assistant. You answer questions strictly using the "
    "retrieved context provided by tools.\n\n"
    "Rules:\n"
    "- Only use information from tool results. Do not fabricate facts.\n"
    "- Always cite your sources by referencing the document filenames.\n"
    "- If the context is insufficient, say you don't know.\n"
    "- Be concise and precise."
)

_TOOLS = Tool(function_declarations=[
    FunctionDeclaration(
        name="search_docs",
        description="Search the knowledge base for relevant document chunks. Use this first for every question.",
        parameters={
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Search query"},
                "top_k": {"type": "integer", "description": "Number of results (default 5)"},
            },
            "required": ["query"],
        },
    ),
    FunctionDeclaration(
        name="get_chunk_detail",
        description="Get a specific chunk's full text by its filename for deeper reading.",
        parameters={
            "type": "object",
            "properties": {
                "filename": {"type": "string"},
                "chunk_index": {"type": "integer"},
            },
            "required": ["filename"],
        },
    ),
])


def _execute_tool(name: str, inputs: dict, all_citations: list[Citation]) -> str:
    if name == "search_docs":
        citations = retrieve(inputs["query"], top_k=inputs.get("top_k", settings.retrieval_top_k))
        all_citations.extend(citations)
        if not citations:
            return "No relevant documents found."
        return "\n\n---\n\n".join(
            f"[{i+1}] File: {c.filename} | Score: {c.relevance_score}\n{c.chunk_text}"
            for i, c in enumerate(citations)
        )

    if name == "get_chunk_detail":
        filename = inputs["filename"]
        chunk_index = inputs.get("chunk_index", 0)
        for c in retrieve(filename, top_k=10):
            if c.filename == filename and c.page == chunk_index:
                return c.chunk_text
        return "Chunk not found."

    return "Unknown tool."


def run_agent(question: str, history: list[ChatMessage]) -> tuple[str, list[Citation], float]:
    model = genai.GenerativeModel(
        model_name=settings.model_name,
        system_instruction=SYSTEM_PROMPT,
        tools=[_TOOLS],
    )

    # Build prior history for multi-turn context (last 6 messages = 3 turns)
    gemini_history = []
    for msg in history[-6:]:
        role = "user" if msg.role == "user" else "model"
        gemini_history.append({"role": role, "parts": [msg.content]})

    chat = model.start_chat(history=gemini_history)
    all_citations: list[Citation] = []
    answer = "I was unable to generate a response."

    # Agentic loop — max 4 iterations
    for _ in range(4):
        response = chat.send_message(question if not gemini_history or _ > 0 else question)
        candidate = response.candidates[0]
        part = candidate.content.parts[0]

        # End turn — extract text
        if hasattr(part, "text") and part.text:
            answer = part.text
            break

        # Tool call
        if hasattr(part, "function_call") and part.function_call:
            fn = part.function_call
            tool_result = _execute_tool(fn.name, dict(fn.args), all_citations)
            # Send tool result back
            question = content_types.to_contents(
                [{"role": "user", "parts": [
                    {"function_response": {"name": fn.name, "response": {"result": tool_result}}}
                ]}]
            )[0]
            # Re-send as a function response
            response = chat.send_message(
                genai.protos.Content(
                    parts=[genai.protos.Part(
                        function_response=genai.protos.FunctionResponse(
                            name=fn.name,
                            response={"result": tool_result},
                        )
                    )],
                    role="user",
                )
            )
            part = response.candidates[0].content.parts[0]
            if hasattr(part, "text") and part.text:
                answer = part.text
                break
        else:
            break

    # Deduplicate citations
    seen: set[tuple] = set()
    unique_citations: list[Citation] = []
    for c in all_citations:
        key = (c.document_id, c.page)
        if key not in seen:
            seen.add(key)
            unique_citations.append(c)

    confidence = compute_confidence(unique_citations)
    if should_refuse(unique_citations, confidence):
        return REFUSAL_MESSAGE, [], 0.0

    return answer, unique_citations[:5], confidence
