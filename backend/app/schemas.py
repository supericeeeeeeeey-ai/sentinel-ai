from datetime import datetime
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field

RiskLevel = Literal["low", "medium", "high", "critical"]
SecurityLevel = Literal["excellent", "good", "fair", "poor"]

class UrlAnalyzeRequest(BaseModel):
    url: str = Field(min_length=1, max_length=2048)

class TextAnalyzeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20000)
    channel: str = Field(default="unknown", max_length=32)

class KnowledgeAskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=4, ge=1, le=8)

class AssessmentAnswer(BaseModel):
    question_id: str
    option_id: str

class AssessmentSubmitRequest(BaseModel):
    answers: list[AssessmentAnswer] = Field(min_length=1)

class TrainingSubmitRequest(BaseModel):
    case_id: str
    option_id: str

class SignalModel(BaseModel):
    id: str
    label: str
    category: str
    severity: str
    evidence: str = ""
    explanation: str = ""

class AnalysisResult(BaseModel):
    id: int | None = None
    kind: Literal["url", "text"]
    input_value: str
    risk_score: int
    risk_level: RiskLevel
    summary: str
    signals: list[SignalModel] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    verified_facts: list[str] = Field(default_factory=list)
    ai_inferences: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    ai_mode: str = "rule_based"
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime | None = None

class DashboardStats(BaseModel):
    total_analyses: int = 0
    high_risk: int = 0
    assessments: int = 0
    training_completed: int = 0

class RiskDistribution(BaseModel):
    low: int = 0
    medium: int = 0
    high: int = 0
    critical: int = 0

class DashboardResponse(BaseModel):
    stats: DashboardStats
    risk_distribution: RiskDistribution
    recent: list[AnalysisResult] = Field(default_factory=list)
    latest_assessment: dict[str, Any] | None = None

class AssessmentQuestionOption(BaseModel):
    id: str
    label: str

class AssessmentQuestion(BaseModel):
    id: str
    category: str
    text: str
    options: list[AssessmentQuestionOption]

class AssessmentQuestionsResponse(BaseModel):
    categories: list[str]
    questions: list[AssessmentQuestion]

class AssessmentResult(BaseModel):
    id: int | None = None
    overall_score: int
    level: SecurityLevel
    category_scores: dict[str, int]
    recommendations: list[str]
    created_at: datetime | None = None

class Citation(BaseModel):
    id: str
    title: str
    category: str
    source: str
    score: float

class KnowledgeAnswer(BaseModel):
    answer: str
    citations: list[Citation]
    suggestions: list[str] = Field(default_factory=list)
    ai_mode: str = "retrieval"
    limitations: list[str] = Field(default_factory=list)

class TrainingCaseOption(BaseModel):
    id: str
    label: str

class TrainingCase(BaseModel):
    id: str
    title: str
    scenario: str
    question: str
    category: str
    difficulty: str
    options: list[TrainingCaseOption]

class TrainingCasesResponse(BaseModel):
    cases: list[TrainingCase]

class TrainingProgress(BaseModel):
    total_cases: int
    completed_cases: int
    total_attempts: int
    correct_attempts: int
    completion_percent: int
    completed_case_ids: list[str] = Field(default_factory=list)

class TrainingSubmitResponse(BaseModel):
    correct: bool
    correct_option_id: str
    explanation: str
    score: int
    progress: TrainingProgress

class SettingsStatus(BaseModel):
    ai_mode: str
    llm_configured: bool
    reputation_provider: str
    reputation_configured: bool
    database: str
    privacy: list[str]

class HealthResponse(BaseModel):
    status: str
    version: str
    ai_mode: str

class AnalysisRecordModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    kind: str
    input_value: str
    risk_score: int
    risk_level: str
    summary: str
    ai_mode: str
    created_at: datetime
