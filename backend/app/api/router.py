from __future__ import annotations

from fastapi import APIRouter

from .analysis import router as analysis_router
from .assessment import router as assessment_router
from .knowledge import router as knowledge_router
from .meta import router as meta_router
from .training import router as training_router

api_router = APIRouter()
api_router.include_router(meta_router)
api_router.include_router(analysis_router)
api_router.include_router(knowledge_router)
api_router.include_router(assessment_router)
api_router.include_router(training_router)
