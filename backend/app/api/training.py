from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from ..database import TrainingRecord, get_db
from ..schemas import (
    TrainingCasesResponse,
    TrainingProgress,
    TrainingSubmitRequest,
    TrainingSubmitResponse,
)
from .common import orchestrator

router = APIRouter(tags=["training"])


def _progress(db: Session) -> dict[str, Any]:
    cases = orchestrator.training_cases()
    total_attempts = db.scalar(select(func.count()).select_from(TrainingRecord)) or 0
    correct_attempts = db.scalar(
        select(func.count()).select_from(TrainingRecord).where(TrainingRecord.correct.is_(True))
    ) or 0
    completed_cases = db.scalar(
        select(func.count(distinct(TrainingRecord.case_id))).where(TrainingRecord.correct.is_(True))
    ) or 0
    completed_case_ids = sorted(
        str(case_id)
        for case_id in db.scalars(
            select(TrainingRecord.case_id)
            .where(TrainingRecord.correct.is_(True))
            .distinct()
        ).all()
    )
    total_cases = len(cases)
    return {
        "total_cases": total_cases,
        "completed_cases": int(completed_cases),
        "total_attempts": int(total_attempts),
        "correct_attempts": int(correct_attempts),
        "completion_percent": round((int(completed_cases) / total_cases) * 100) if total_cases else 0,
        "completed_case_ids": completed_case_ids,
    }


@router.get("/training/cases", response_model=TrainingCasesResponse)
def training_cases() -> TrainingCasesResponse:
    return TrainingCasesResponse(cases=orchestrator.training_cases())


@router.post("/training/submit", response_model=TrainingSubmitResponse)
def submit_training(payload: TrainingSubmitRequest, db: Session = Depends(get_db)) -> TrainingSubmitResponse:
    try:
        result = orchestrator.submit_training(payload.case_id, payload.option_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    record = TrainingRecord(
        case_id=payload.case_id,
        option_id=payload.option_id,
        correct=bool(result["correct"]),
        score=int(result["score"]),
    )
    db.add(record)
    db.commit()
    return TrainingSubmitResponse(
        correct=bool(result["correct"]),
        correct_option_id=str(result["correct_option_id"]),
        explanation=str(result["explanation"]),
        score=int(result["score"]),
        progress=_progress(db),
    )


@router.get("/training/progress", response_model=TrainingProgress)
def training_progress(db: Session = Depends(get_db)) -> TrainingProgress:
    return TrainingProgress(**_progress(db))
