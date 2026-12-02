from __future__ import annotations

from typing import Any

from ..core.llm import LLMClient
from ..core.reputation import check_reputation
from ..core.risk import clamp, level_from_score, level_label
from ..core.security import URLFacts, validate_public_url
from .base import AgentResult

SUSPICIOUS_TLDS = {
    ".zip", ".mov", ".top", ".xyz", ".click", ".link", ".live", ".icu",
    ".cam", ".rest", ".buzz", ".country", ".gq", ".tk", ".ml", ".cf",
}
SHORTENERS = {
    "bit.ly", "t.co", "tinyurl.com", "goo.gl", "is.gd", "buff.ly", "ow.ly",
    "cutt.ly", "shorturl.at", "rb.gy",
}
SENSITIVE_WORDS = {
    "login": "登录", "signin": "登录", "verify": "验证", "account": "账户",
    "secure": "安全", "update": "更新", "wallet": "钱包", "bank": "银行",
    "pay": "支付", "prize": "奖品", "gift": "礼品", "free": "免费",
    "support": "客服", "unlock": "解锁", "confirm": "确认",
}


class UrlAgent:
    name = "URL Analysis Agent"

    def __init__(self) -> None:
        self.llm = LLMClient()

    def analyze(self, url: str) -> AgentResult:
        facts = validate_public_url(url)
        signals: list[dict[str, Any]] = []
        verified_facts = self._facts(facts)
        inferences: list[str] = []

        def add(signal_id: str, label: str, category: str, severity: str, evidence: str, explanation: str, weight: int) -> None:
            signals.append({
                "id": signal_id,
                "label": label,
                "category": category,
                "severity": severity,
                "evidence": evidence,
                "explanation": explanation,
            })
            inferences.append(f"{label}：{explanation}")

        if facts.is_punycode:
            add("punycode", "国际化域名/同形字风险", "域名结构", "high", facts.ascii_host,
                "域名包含 Punycode 编码，可能被用于仿冒外观相似的品牌域名。", 22)
        if facts.is_ip_literal:
            add("ip_literal", "直接使用 IP 地址", "域名结构", "medium", facts.ascii_host,
                "使用 IP 地址而非域名，常见于临时站点，也会绕过部分域名信誉检查。", 16)
        if facts.label_count >= 4:
            add("many_subdomains", "子域名层级过多", "域名结构", "medium", facts.ascii_host,
                "过多子域名可能用于制造“看起来像官方”的错觉。", 10)
        if facts.host_length > 30:
            add("long_host", "域名过长", "域名结构", "low", facts.ascii_host,
                "过长的域名会降低可读性，容易被用于拼接品牌词和诱导词。", 6)
        for tld in SUSPICIOUS_TLDS:
            if facts.ascii_host.endswith(tld):
                add("suspicious_tld", "高风险/廉价顶级域", "域名结构", "medium", tld,
                    "该顶级域常被批量注册用于短期活动，但不能单独证明恶意。", 10)
                break
        host_path = (facts.ascii_host + facts.path).lower()
        matched_words = [word for word in SENSITIVE_WORDS if word in host_path]
        if matched_words:
            add("sensitive_keywords", "包含敏感诱导词", "页面语义", "medium", ", ".join(matched_words[:4]),
                "登录、验证、奖品、支付等词常被钓鱼页面用于诱导操作。", min(12, 4 * len(matched_words)))
        if facts.ascii_host in SHORTENERS:
            add("shortener", "短链接", "跳转风险", "medium", facts.ascii_host,
                "短链接隐藏了真实目标地址，点击前无法直接判断最终落点。", 10)
        if facts.port and facts.port not in {80, 443, 8080, 8443}:
            add("nonstandard_port", "非标准端口", "连接结构", "low", str(facts.port),
                "非标准端口可能用于临时服务，也可能是正常业务配置，需要结合上下文。", 5)
        if not facts.dns_resolved and not facts.is_ip_literal:
            add("unresolved", "域名暂未解析", "可用性", "medium", facts.ascii_host,
                "当前 DNS 未返回可用地址，可能是新注册、已失效或配置异常。", 10)

        reputation = check_reputation(facts.normalized)
        if reputation.checked:
            verified_facts.extend(reputation.details)
        elif reputation.details:
            verified_facts.extend(reputation.details)
        if reputation.malicious:
            add("reputation_hit", "信誉源命中", "外部信誉", "critical", reputation.provider,
                "可信信誉源返回了恶意或钓鱼相关记录，这是比启发式更强的风险证据。", 40)

        signal_ids = {item["id"] for item in signals}
        score_value = 6 + sum(self._weight(item["id"]) for item in signals)
        if "punycode" in signal_ids and "sensitive_keywords" in signal_ids:
            score_value += 12
        if "ip_literal" in signal_ids and "sensitive_keywords" in signal_ids:
            score_value += 8
        score = clamp(score_value)
        if reputation.malicious:
            score = max(score, 82)
        level = level_from_score(score)
        summary = self._summary(level, bool(signals), reputation.checked, reputation.malicious)
        recommendations = self._recommendations(level, signals, reputation.checked)
        limitations = [
            "本分析不会访问目标网页内容，也不会执行页面脚本，以避免 SSRF 和恶意内容风险。",
            "本地启发式信号只能说明“值得警惕”，不能证明网址安全或恶意。",
        ]
        if not reputation.checked:
            limitations.append("当前未配置可用信誉源，未对域名历史举报记录做外部验证。")
        if facts.dns_error:
            limitations.append(facts.dns_error)

        if self.llm.enabled:
            narrative = self.llm.generate_text(
                "你是网络安全分析助手。只根据给定事实写一段不超过180字的中文风险解释，不要改变风险等级，不要虚构未提供的信息。",
                f"网址：{facts.normalized}\n风险等级：{level_label(level)}\n信号：{signals}\n信誉源：{reputation.details}",
            )
            if narrative:
                summary = narrative[:600]
                inferences.append("风险解释由已配置的大模型生成，但风险分数和等级仍由确定性规则决定。")

        metadata: dict[str, Any] = {
            "url": facts.normalized,
            "scheme": facts.scheme,
            "host": facts.ascii_host,
            "port": facts.port,
            "path": facts.path,
            "query": facts.query,
            "resolved_ips": facts.resolved_ips,
            "dns_resolved": facts.dns_resolved,
            "is_punycode": facts.is_punycode,
            "is_ip_literal": facts.is_ip_literal,
            "reputation": {
                "provider": reputation.provider,
                "checked": reputation.checked,
                "malicious": reputation.malicious,
                "verified": reputation.verified,
                "details": reputation.details,
            },
        }
        return AgentResult(
            agent=self.name,
            summary=summary,
            risk_score=score,
            risk_level=level,
            signals=signals,
            recommendations=recommendations,
            verified_facts=verified_facts,
            ai_inferences=inferences,
            limitations=limitations,
            ai_mode="llm+rule" if self.llm.enabled and summary else "rule_based",
            metadata=metadata,
        )

    @staticmethod
    def _weight(signal_id: str) -> int:
        return {
            "punycode": 22, "ip_literal": 16, "many_subdomains": 10,
            "long_host": 6, "suspicious_tld": 10, "sensitive_keywords": 12,
            "shortener": 10, "nonstandard_port": 5, "unresolved": 10,
            "reputation_hit": 40,
        }.get(signal_id, 6)

    @staticmethod
    def _facts(facts: URLFacts) -> list[str]:
        items = [
            f"协议：{facts.scheme}",
            f"标准化域名：{facts.ascii_host}",
            f"路径：{facts.path}",
        ]
        if facts.port:
            items.append(f"端口：{facts.port}")
        if facts.is_punycode:
            items.append("域名包含 Punycode 编码")
        if facts.resolved_ips:
            items.append(f"DNS 解析结果：{', '.join(facts.resolved_ips[:4])}")
        else:
            items.append("DNS 未返回可用地址")
        return items

    @staticmethod
    def _summary(level: str, has_signals: bool, reputation_checked: bool, malicious: bool) -> str:
        if malicious:
            return "信誉源命中恶意或钓鱼记录，建议立即停止访问，不要输入任何账号、验证码或支付信息。"
        if level == "critical":
            return "检测到多项高风险结构或语义信号，网址存在较高钓鱼/诈骗嫌疑，建议不要继续访问。"
        if level == "high":
            return "该网址存在明显的可疑特征，建议先通过官方渠道核实，不要直接登录或支付。"
        if level == "medium":
            return "发现若干需要警惕的信号，但不足以确认恶意；请在访问前核实域名和页面身份。"
        if has_signals:
            return "仅发现少量弱信号，本地分析无法证明该网址安全，涉及账号和资金操作时仍需谨慎。"
        if not reputation_checked:
            return "未发现明显的结构性风险信号，但未配置外部信誉源，不能据此认定网址安全。"
        return "未发现明显的结构性风险信号，信誉源也未返回命中；仍建议通过官方入口访问。"

    @staticmethod
    def _recommendations(level: str, signals: list[dict[str, Any]], reputation_checked: bool) -> list[str]:
        ids = {item["id"] for item in signals}
        recommendations = ["不要在该页面输入密码、短信验证码、银行卡号或人脸识别信息。"]
        if "punycode" in ids or "sensitive_keywords" in ids:
            recommendations.append("仔细核对官方域名，优先手动输入已知官方网址，不要从聊天窗口直接跳转。")
        if "shortener" in ids:
            recommendations.append("先展开短链接确认真实目标域名，再决定是否访问。")
        if "reputation_hit" in ids:
            recommendations.append("停止访问并保留网址、截图和聊天记录；如已输入信息，立即修改相关密码并联系平台。")
        if not reputation_checked:
            recommendations.append("如需更强结论，可配置 Google Safe Browsing 或 URLhaus 信誉源后重新检测。")
        recommendations.append("涉及支付、登录或下载安装包时，优先使用官方 App 或官方客服渠道核实。")
        return recommendations
