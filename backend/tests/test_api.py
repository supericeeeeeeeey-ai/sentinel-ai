from fastapi.testclient import TestClient

from app.main import app


def test_health_and_dashboard():
    with TestClient(app) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"
        dashboard = client.get("/api/dashboard")
        assert dashboard.status_code == 200
        assert "stats" in dashboard.json()


def test_url_analysis_rejects_private_address():
    with TestClient(app) as client:
        response = client.post("/api/analyze/url", json={"url": "http://127.0.0.1:8000"})
        assert response.status_code == 400
        assert response.json()["detail"]["code"] == "private_address"


def test_text_analysis_smoke():
    with TestClient(app) as client:
        response = client.post(
            "/api/analyze/text",
            json={"text": "客服说账户被冻结，请立即转账到安全账户并发送验证码。", "channel": "sms"},
        )
        assert response.status_code == 200
        payload = response.json()
        assert payload["kind"] == "text"
        assert payload["risk_level"] in {"high", "critical"}
        assert payload["signals"]


def test_knowledge_and_assessment_and_training():
    with TestClient(app) as client:
        suggestions = client.get("/api/knowledge/suggestions")
        assert suggestions.status_code == 200
        assert suggestions.json()["suggestions"]

        answer = client.post("/api/knowledge/ask", json={"question": "如何识别钓鱼链接？", "top_k": 3})
        assert answer.status_code == 200
        assert answer.json()["citations"]

        questions_response = client.get("/api/assessment/questions")
        assert questions_response.status_code == 200
        questions = questions_response.json()["questions"]
        answers = [{"question_id": item["id"], "option_id": "a"} for item in questions]
        assessment = client.post("/api/assessment/submit", json={"answers": answers})
        assert assessment.status_code == 200
        assert assessment.json()["overall_score"] >= 90

        cases_response = client.get("/api/training/cases")
        assert cases_response.status_code == 200
        case = cases_response.json()["cases"][0]
        submission = client.post(
            "/api/training/submit",
            json={"case_id": case["id"], "option_id": "b"},
        )
        assert submission.status_code == 200
        assert submission.json()["correct"] is True
