from __future__ import annotations

from typing import Any

from ..core.llm import LLMClient
from ..core.risk import level_from_score, level_label
from ..core.security import extract_phone_numbers, extract_urls
from ..core.text_signals import recommendations_for_signals, risk_from_text
from .base import AgentResult


class TextAgent:
    name = "Text Analysis Agent"

    def __init__(self) -> None:
        self.llm = LLMClient()

    def analyze(self, text: str, channel: str = "unknown") -> AgentResult:
        score, level, signals = risk_from_text(text)
        urls = extract_urls(text)
        phones = extract_phone_numbers(text)
        verified_facts: list[str] = [
            f"文本长度：{len(text)} 个字符",
            f"检测到链接数量：{len(urls)}",
        ]
        if urls:
            verified_facts.append("文本包含可提取的网址：" + "；".join(urls[:3]))
        if phones:
            verified_facts.append("文本包含疑似手机号：" + "；".join(phones[:3]))

        inferences = [f"{item.label}：{item.explanation}" for item in signals]
        summary = self._summary(level, signals)
        recommendations = recommendations_for_signals(signals)
        if urls:
            recommendations.append("文本中的链接建议单独提交到“网址安全检测”做结构化分析。")
        limitations = [
            "文本分析基于语言特征和规则，无法确认对方真实身份，也不能替代平台或警方的调查。",
            "诈骗话术会不断变化，未命中特征不代表绝对安全。",
        ]

        if self.llm.enabled:
            narrative = self.llm.generate_text(
                "你是反诈骗分析助手。只根据给定文本和风险信号写一段不超过180字的中文解释，不要改变风险等级，不要编造事实。",
                f"渠道：{channel}\n风险等级：{level_label(level)}\n信号：{[item.label for item in signals]}\n文本：{text[:1200]}",
            )
            if narrative:
                summary = narrative[:600]
                inferences.append("解释文本由已配置的大模型生成，风险分数和等级仍由确定性规则决定。")

        metadata: dict[str, Any] = {
            "channel": channel,
            "character_count": len(text),
            "urls": urls,
            "phone_numbers": phones,
            "signal_count": len(signals),
        }
        return AgentResult(
            agent=self.name,
            summary=summary,
            risk_score=score,
            risk_level=level,
            signals=[item.to_dict() for item in signals],
            recommendations=recommendations,
            verified_facts=verified_facts,
            ai_inferences=inferences,
            limitations=limitations,
            ai_mode="llm+rule" if self.llm.enabled and summary else "rule_based",
            metadata=metadata,
        )

    @staticmethod
    def _summary(level: str, signals: list[Any]) -> str:
        labels = "、".join(item.label for item in signals[:4])
        if level == "critical":
            return f"文本命中多项严重风险信号（{labels}），高度疑似诈骗，请立即停止转账、提供验证码或共享屏幕。"
        if level == "high":
            return f"文本包含明显的高风险诱导特征（{labels}），建议不要按对方要求操作，并通过官方渠道核实。"
        if level == "medium":
            return f"文本存在需要警惕的话术特征（{labels}），请结合发送者身份和上下文谨慎判断。"
        if signals:
            return f"文本仅命中少量弱信号（{labels}），但仍需注意链接、转账和验证码请求。"
        return "未识别到常见诈骗话术特征，但这不等于对方可信；涉及资金和账号操作仍需独立核实。"
