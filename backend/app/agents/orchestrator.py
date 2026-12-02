from __future__ import annotations

from typing import Any

from .assessment_agent import AssessmentAgent
from .base import AgentResult
from .knowledge_agent import KnowledgeAgent
from .report_agent import ReportAgent
from .text_agent import TextAgent
from .training_agent import TrainingAgent
from .url_agent import UrlAgent


class Orchestrator:
    name = "Orchestrator Agent"

    def __init__(self) -> None:
        self.url_agent = UrlAgent()
        self.text_agent = TextAgent()
        self.knowledge_agent = KnowledgeAgent()
        self.assessment_agent = AssessmentAgent()
        self.training_agent = TrainingAgent()
        self.report_agent = ReportAgent()

    def analyze_url(self, url: str) -> AgentResult:
        result = self.url_agent.analyze(url)
        result.metadata["report"] = self.report_agent.build("url", url, result)
        return result

    def analyze_text(self, text: str, channel: str = "unknown") -> AgentResult:
        result = self.text_agent.analyze(text, channel)
        result.metadata["report"] = self.report_agent.build("text", text, result)
        return result

    def ask_knowledge(self, question: str, top_k: int = 4) -> dict[str, Any]:
        return self.knowledge_agent.ask(question, top_k)

    def assessment_questions(self) -> dict[str, Any]:
        return self.assessment_agent.get_questions()

    def evaluate_assessment(self, answers: dict[str, str]) -> dict[str, Any]:
        return self.assessment_agent.evaluate(answers)

    def training_cases(self) -> list[dict[str, Any]]:
        return self.training_agent.public_cases()

    def submit_training(self, case_id: str, option_id: str) -> dict[str, Any]:
        return self.training_agent.submit(case_id, option_id)

    @staticmethod
    def detect_intent(text: str) -> str:
        lowered = (text or "").strip().lower()
        if lowered.startswith(("http://", "https://")):
            return "url"
        return "text"
