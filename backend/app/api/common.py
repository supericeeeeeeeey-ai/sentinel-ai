from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from ..agents.base import AgentResult
from ..agents.orchestrator import Orchestrator
from ..database import AnalysisRecord, AssessmentRecord, json_dumps, json_loads
from ..schemas import AnalysisResult, AssessmentResult

orchestrator = Orchestrator()


def _as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def save_analysis(db: Session, result: AgentResult, kind: str, input_value: str) -> AnalysisRecord:
    record = AnalysisRecord(
        kind=kind,
        input_value=input_value,
        risk_score=result.risk_score,
        risk_level=result.risk_level,
        summary=result.summary,
        details_json=json_dumps({
            "signals": result.signals,
            "recommendations": result.recommendations,
            "verified_facts": result.verified_facts,
            "ai_inferences": result.ai_inferences,
            "limitations": result.limitations,
            "metadata": result.metadata,
        }),
        ai_mode=result.ai_mode,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def record_to_analysis(record: AnalysisRecord) -> AnalysisResult:
    details = json_loads(record.details_json, {})
    return AnalysisResult(
        id=record.id,
        kind=record.kind,  # type: ignore[arg-type]
        input_value=record.input_value,
        risk_score=record.risk_score,
        risk_level=record.risk_level,  # type: ignore[arg-type]
        summary=record.summary,
        signals=details.get("signals", []),
        recommendations=details.get("recommendations", []),
        verified_facts=details.get("verified_facts", []),
        ai_inferences=details.get("ai_inferences", []),
        limitations=details.get("limitations", []),
        ai_mode=record.ai_mode,
        metadata=details.get("metadata", {}),
        created_at=_as_utc(record.created_at),
    )


def save_assessment(db: Session, result: dict[str, Any], answers: dict[str, str]) -> AssessmentRecord:
    record = AssessmentRecord(
        overall_score=int(result["overall_score"]),
        level=str(result["level"]),
        category_scores_json=json_dumps(result["category_scores"]),
        recommendations_json=json_dumps(result["recommendations"]),
        answers_json=json_dumps(answers),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def record_to_assessment(record: AssessmentRecord) -> AssessmentResult:
    return AssessmentResult(
        id=record.id,
        overall_score=record.overall_score,
        level=record.level,  # type: ignore[arg-type]
        category_scores=json_loads(record.category_scores_json, {}),
        recommendations=json_loads(record.recommendations_json, []),
        created_at=_as_utc(record.created_at),
    )
