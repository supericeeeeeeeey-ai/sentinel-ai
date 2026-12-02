from fastapi.testclient import TestClient

from app.main import app


def test_settings_status_exposes_mode_privacy_and_database():
    with TestClient(app) as client:
        response = client.get("/api/settings/status")
        assert response.status_code == 200
        payload = response.json()

        assert payload["ai_mode"] in {"rule_based", "llm+rule"}
        assert isinstance(payload["privacy"], list)
        assert payload["privacy"]
        assert all(isinstance(item, str) for item in payload["privacy"])
        assert isinstance(payload["database"], str)
        assert payload["database"]

        assert "reputation_provider" in payload
        assert isinstance(payload["reputation_provider"], str)