from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from ..core.security import URLValidationError
from ..database import AnalysisRecord, AssessmentRecord, TrainingRecord, get_db
from ..schemas import (
    AnalysisResult,
    DashboardResponse,
    DashboardStats,
    RiskDistribution,
    TextAnalyzeRequest,
    UrlAnalyzeRequest,
)
from .common import orchestrator, record_to_analysis, record_to_assessment, save_analysis

router = APIRouter(tags=["analysis"])


@router.post("/analyze/url", response_model=AnalysisResult)
def analyze_url(payload: UrlAnalyzeRequest, db: Session = Depends(get_db)) -> AnalysisResult:
    try:
        result = orchestrator.analyze_url(payload.url.strip())
    except URLValidationError as exc:
        raise HTTPException(status_code=400, detail={"code": exc.code, "message": exc.message}) from exc
    record = save_analysis(db, result, "url", payload.url.strip())
    return record_to_analysis(record)


@router.post("/analyze/text", response_model=AnalysisResult)
def analyze_text(payload: TextAnalyzeRequest, db: Session = Depends(get_db)) -> AnalysisResult:
    result = orchestrator.analyze_text(payload.text.strip(), payload.channel)
    record = save_analysis(db, result, "text", payload.text.strip())
    return record_to_analysis(record)


@router.get("/history", response_model=list[AnalysisResult])
def list_history(
    kind: str | None = Query(default=None, pattern="^(url|text)$"),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[AnalysisResult]:
    statement = select(AnalysisRecord).order_by(desc(AnalysisRecord.created_at)).limit(limit)
    if kind:
        statement = statement.where(AnalysisRecord.kind == kind)
    records = db.scalars(statement).all()
    return [record_to_analysis(record) for record in records]


@router.get("/history/{record_id}", response_model=AnalysisResult)
def get_history(record_id: int, db: Session = Depends(get_db)) -> AnalysisResult:
    record = db.get(AnalysisRecord, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="记录不存在。")
    return record_to_analysis(record)


@router.delete("/history/{record_id}")
def delete_history(record_id: int, db: Session = Depends(get_db)) -> dict[str, bool]:
    record = db.get(AnalysisRecord, record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="记录不存在。")
    db.delete(record)
    db.commit()
    return {"deleted": True}


@router.get("/dashboard", response_model=DashboardResponse)
def dashboard(db: Session = Depends(get_db)) -> DashboardResponse:
    total = db.scalar(select(func.count()).select_from(AnalysisRecord)) or 0
    high_risk = db.scalar(
        select(func.count()).select_from(AnalysisRecord).where(AnalysisRecord.risk_level.in_(["high", "critical"]))
    ) or 0
    assessments = db.scalar(select(func.count()).select_from(AssessmentRecord)) or 0
    training_completed = db.scalar(
        select(func.count()).select_from(TrainingRecord).where(TrainingRecord.correct.is_(True))
    ) or 0

    distribution = RiskDistribution()
    rows = db.execute(
        select(AnalysisRecord.risk_level, func.count()).group_by(AnalysisRecord.risk_level)
    ).all()
    for level, count in rows:
        if level in {"low", "medium", "high", "critical"}:
            setattr(distribution, level, int(count))

    recent_records = db.scalars(
        select(AnalysisRecord).order_by(desc(AnalysisRecord.created_at)).limit(5)
    ).all()
    latest = db.scalars(
        select(AssessmentRecord).order_by(desc(AssessmentRecord.created_at)).limit(1)
    ).first()

    return DashboardResponse(
        stats=DashboardStats(
            total_analyses=int(total),
            high_risk=int(high_risk),
            assessments=int(assessments),
            training_completed=int(training_completed),
        ),
        risk_distribution=distribution,
        recent=[record_to_analysis(record) for record in recent_records],
        latest_assessment=record_to_assessment(latest).model_dump() if latest else None,
    )
