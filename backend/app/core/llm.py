from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from ..config import get_settings

logger = logging.getLogger(__name__)


class LLMClient:
    """Optional OpenAI-compatible adapter.

    The product never lets the model override a deterministic risk verdict. It is
    only used to improve the narrative when explicitly configured.
    """

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def enabled(self) -> bool:
        return self.settings.llm_enabled

    def generate_text(self, system_prompt: str, user_prompt: str) -> str | None:
        if not self.enabled:
            return None
        endpoint = self.settings.llm_base_url.rstrip("/") + "/chat/completions"
        headers = {"Content-Type": "application/json"}
        if self.settings.llm_api_key:
            headers["Authorization"] = f"Bearer {self.settings.llm_api_key}"
        payload = {
            "model": self.settings.llm_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
        }
        try:
            response = httpx.post(
                endpoint,
                headers=headers,
                json=payload,
                timeout=self.settings.llm_timeout_seconds,
            )
            response.raise_for_status()
            data: dict[str, Any] = response.json()
            content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            return str(content).strip() or None
        except Exception as exc:  # noqa: BLE001
            logger.warning("LLM narrative generation failed: %s", exc)
            return None


def safe_json_loads(value: str) -> dict[str, Any] | None:
    try:
        parsed = json.loads(value)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None
