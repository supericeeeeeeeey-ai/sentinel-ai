from __future__ import annotations

from dataclasses import dataclass, field
import logging

import httpx

from ..config import get_settings

logger = logging.getLogger(__name__)


@dataclass
class ReputationResult:
    provider: str
    checked: bool = False
    malicious: bool = False
    details: list[str] = field(default_factory=list)
    error: str | None = None
    verified: bool = False


def check_reputation(url: str) -> ReputationResult:
    settings = get_settings()
    provider = (settings.reputation_provider or "none").lower()
    if provider in {"none", "off", "disabled"}:
        return ReputationResult(
            provider="none",
            checked=False,
            details=["未配置外部信誉源，本次仅使用本地结构与话术特征分析。"],
        )
    if provider == "urlhaus":
        return _check_urlhaus(url)
    if provider in {"safe_browsing", "google"}:
        return _check_safe_browsing(url, settings.safe_browsing_key)
    return ReputationResult(
        provider=provider,
        checked=False,
        details=[f"未知信誉源 {provider}，已回退为本地分析。"],
    )


def _check_urlhaus(url: str) -> ReputationResult:
    endpoint = "https://urlhaus-api.abuse.ch/v1/url/"
    try:
        response = httpx.post(endpoint, data={"url": url}, timeout=8.0)
        response.raise_for_status()
        payload = response.json()
    except Exception as exc:  # noqa: BLE001 - external source failure must not break analysis
        logger.warning("URLhaus check failed: %s", exc)
        return ReputationResult(
            provider="urlhaus",
            checked=False,
            error="信誉源暂时不可用",
            details=["URLhaus 查询失败，本次不将其作为风险结论依据。"],
        )

    status = str(payload.get("query_status", "")).lower()
    if status == "no_results":
        return ReputationResult(
            provider="urlhaus",
            checked=True,
            malicious=False,
            verified=True,
            details=["URLhaus 未检索到该网址的公开恶意 URL 记录。"],
        )
    if status == "ok":
        url_status = str(payload.get("url_status", "unknown"))
        threat = payload.get("threat") or "unknown"
        return ReputationResult(
            provider="urlhaus",
            checked=True,
            malicious=True,
            verified=True,
            details=[
                f"URLhaus 检索到公开记录：状态={url_status}，威胁类型={threat}。",
                "公开信誉记录只能说明该 URL 曾被举报，仍需结合当前页面内容判断。",
            ],
        )
    return ReputationResult(
        provider="urlhaus",
        checked=True,
        malicious=False,
        verified=True,
        details=[f"URLhaus 返回状态：{status or 'unknown'}。"],
    )


def _check_safe_browsing(url: str, api_key: str) -> ReputationResult:
    if not api_key:
        return ReputationResult(
            provider="safe_browsing",
            checked=False,
            details=["未配置 Google Safe Browsing API Key。"],
        )
    endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    body = {
        "client": {"clientId": "sentinel-ai", "clientVersion": "0.1.0"},
        "threatInfo": {
            "threatTypes": ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    try:
        response = httpx.post(endpoint, json=body, timeout=8.0)
        response.raise_for_status()
        payload = response.json()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Safe Browsing check failed: %s", exc)
        return ReputationResult(
            provider="safe_browsing",
            checked=False,
            error="信誉源暂时不可用",
            details=["Google Safe Browsing 查询失败，本次不将其作为风险结论依据。"],
        )
    matches = payload.get("matches") or []
    if matches:
        types = sorted({str(item.get("threatType", "UNKNOWN")) for item in matches})
        return ReputationResult(
            provider="safe_browsing",
            checked=True,
            malicious=True,
            verified=True,
            details=[f"Google Safe Browsing 命中威胁类型：{', '.join(types)}。"],
        )
    return ReputationResult(
        provider="safe_browsing",
        checked=True,
        malicious=False,
        verified=True,
        details=["Google Safe Browsing 未返回威胁匹配。"],
    )
