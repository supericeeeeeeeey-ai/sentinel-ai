from __future__ import annotations

from fastapi import APIRouter

from ..config import get_settings
from ..schemas import HealthResponse, SettingsStatus

router = APIRouter(tags=["meta"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        version=settings.app_version,
        ai_mode="llm+rule" if settings.llm_enabled else "rule_based",
    )


@router.get("/settings/status", response_model=SettingsStatus)
def settings_status() -> SettingsStatus:
    settings = get_settings()
    provider = (settings.reputation_provider or "none").lower()
    return SettingsStatus(
        ai_mode="llm+rule" if settings.llm_enabled else "rule_based",
        llm_configured=settings.llm_enabled,
        reputation_provider=provider,
        reputation_configured=provider not in {"none", "off", "disabled"},
        database="SQLite" if settings.database_url.startswith("sqlite") else settings.database_url.split(":", 1)[0],
        privacy=[
            "网址分析不会抓取目标网页内容，避免 SSRF 和恶意脚本执行。",
            "检测记录默认保存在本机 SQLite 数据库中，可在历史记录中删除。",
            "只有在配置外部信誉源时，标准化后的网址才会发送给对应服务。",
            "AI 密钥只通过环境变量读取，不写入数据库、日志或 Git。",
        ],
    )
