from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from ..core.risk import level_label
from .base import AgentResult


class ReportAgent:
    name = "Report Agent"

    def build(self, kind: str, input_value: str, result: AgentResult) -> dict[str, Any]:
        return {
            "title": "网址安全分析报告" if kind == "url" else "诈骗信息分析报告",
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "input": input_value,
            "risk": {
                "score": result.risk_score,
                "level": result.risk_level,
                "label": level_label(result.risk_level),
            },
            "summary": result.summary,
            "sections": [
                {"title": "风险信号", "items": [signal["label"] for signal in result.signals]},
                {"title": "已验证事实", "items": result.verified_facts},
                {"title": "分析推断", "items": result.ai_inferences},
                {"title": "建议动作", "items": result.recommendations},
            ],
            "limitations": result.limitations,
            "agent": result.agent,
            "ai_mode": result.ai_mode,
        }
