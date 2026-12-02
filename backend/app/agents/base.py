from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class AgentResult:
    agent: str
    summary: str
    risk_score: int
    risk_level: str
    signals: list[dict[str, Any]] = field(default_factory=list)
    recommendations: list[str] = field(default_factory=list)
    verified_facts: list[str] = field(default_factory=list)
    ai_inferences: list[str] = field(default_factory=list)
    limitations: list[str] = field(default_factory=list)
    ai_mode: str = "rule_based"
    metadata: dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "agent": self.agent,
            "summary": self.summary,
            "risk_score": self.risk_score,
            "risk_level": self.risk_level,
            "signals": self.signals,
            "recommendations": self.recommendations,
            "verified_facts": self.verified_facts,
            "ai_inferences": self.ai_inferences,
            "limitations": self.limitations,
            "ai_mode": self.ai_mode,
            "metadata": self.metadata,
        }
