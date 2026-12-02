from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel

from ..schemas import KnowledgeAnswer, KnowledgeAskRequest
from .common import orchestrator

router = APIRouter(tags=["knowledge"])


class SuggestionsResponse(BaseModel):
    suggestions: list[str]


@router.post("/knowledge/ask", response_model=KnowledgeAnswer)
def ask_knowledge(payload: KnowledgeAskRequest) -> KnowledgeAnswer:
    result = orchestrator.ask_knowledge(payload.question.strip(), payload.top_k)
    return KnowledgeAnswer(**result)


@router.get("/knowledge/suggestions", response_model=SuggestionsResponse)
def knowledge_suggestions() -> SuggestionsResponse:
    return SuggestionsResponse(suggestions=orchestrator.knowledge_agent.suggestions())
