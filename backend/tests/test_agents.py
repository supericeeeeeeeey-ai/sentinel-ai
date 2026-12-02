from app.agents.assessment_agent import AssessmentAgent
from app.agents.knowledge_agent import KnowledgeAgent
from app.agents.text_agent import TextAgent
from app.agents.training_agent import TrainingAgent
from app.agents.url_agent import UrlAgent
from app.core.reputation import ReputationResult


def test_scam_text_is_high_risk():
    agent = TextAgent()
    result = agent.analyze("客服说我的账户被冻结，需要立即转账到安全账户，并发送短信验证码。", "sms")
    assert result.risk_level in {"high", "critical"}
    assert result.risk_score >= 50
    assert {item["id"] for item in result.signals} & {"authority", "payment", "credential", "threat"}


def test_benign_text_is_low_risk():
    agent = TextAgent()
    result = agent.analyze("明天下午三点开会，记得带笔记本。", "chat")
    assert result.risk_level == "low"
    assert result.risk_score < 25


def test_url_agent_marks_punycode(monkeypatch):
    monkeypatch.setattr(
        "app.core.security._resolve_host_ips",
        lambda host, port: (["93.184.216.34"], None),
    )
    monkeypatch.setattr(
        "app.agents.url_agent.check_reputation",
        lambda url: ReputationResult(provider="test", checked=True, details=["测试信誉源：未命中"]),
    )
    agent = UrlAgent()
    result = agent.analyze("https://xn--80ak6aa92e.com/login")
    assert result.risk_level in {"high", "critical"}
    assert any(item["id"] == "punycode" for item in result.signals)


def test_url_agent_accepts_normal_domain(monkeypatch):
    monkeypatch.setattr(
        "app.core.security._resolve_host_ips",
        lambda host, port: (["93.184.216.34"], None),
    )
    monkeypatch.setattr(
        "app.agents.url_agent.check_reputation",
        lambda url: ReputationResult(provider="test", checked=True, details=["测试信誉源：未命中"]),
    )
    agent = UrlAgent()
    result = agent.analyze("https://example.com/help")
    assert result.risk_level in {"low", "medium"}
    assert result.risk_score < 50


def test_knowledge_retrieval_returns_citation():
    agent = KnowledgeAgent()
    result = agent.ask("如何识别钓鱼链接？", top_k=3)
    assert result["citations"]
    assert any("钓鱼" in item["title"] for item in result["citations"])


def test_assessment_all_good_answers():
    agent = AssessmentAgent()
    answers = {question["id"]: "a" for question in agent.questions}
    result = agent.evaluate(answers)
    assert result["overall_score"] >= 90
    assert result["level"] == "excellent"


def test_training_correct_answer():
    agent = TrainingAgent()
    result = agent.submit("case_parcel", "b")
    assert result["correct"] is True
    assert result["score"] == 100
