from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from ..database import AssessmentRecord, get_db
from ..schemas import (
    AssessmentQuestionsResponse,
    AssessmentResult,
    AssessmentSubmitRequest,
)
from .common import orchestrator, record_to_assessment, save_assessment

router = APIRouter(tags=["assessment"])


@router.get("/assessment/questions", response_model=AssessmentQuestionsResponse)
def assessment_questions() -> AssessmentQuestionsResponse:
    return AssessmentQuestionsResponse(**orchestrator.assessment_questions())


@router.post("/assessment/submit", response_model=AssessmentResult)
def submit_assessment(payload: AssessmentSubmitRequest, db: Session = Depends(get_db)) -> AssessmentResult:
    answers = {item.question_id: item.option_id for item in payload.answers}
    try:
        result = orchestrator.evaluate_assessment(answers)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    record = save_assessment(db, result, answers)
    return record_to_assessment(record)


@router.get("/assessment/latest", response_model=AssessmentResult | None)
def latest_assessment(db: Session = Depends(get_db)) -> AssessmentResult | None:
    record = db.scalars(
        select(AssessmentRecord).order_by(desc(AssessmentRecord.created_at)).limit(1)
    ).first()
    return record_to_assessment(record) if record else None
