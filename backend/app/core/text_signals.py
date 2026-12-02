from __future__ import annotations

from dataclasses import dataclass, field
import re

from .risk import clamp, level_from_score


@dataclass(frozen=True)
class SignalPattern:
    id: str
    label: str
    category: str
    severity: str
    weight: int
    regex: str
    explanation: str


@dataclass
class TextSignal:
    id: str
    label: str
    category: str
    severity: str
    evidence: str
    explanation: str
    weight: int

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "label": self.label,
            "category": self.category,
            "severity": self.severity,
            "evidence": self.evidence,
            "explanation": self.explanation,
        }


PATTERNS: list[SignalPattern] = [
    SignalPattern(
        "urgency", "制造紧迫感", "诱导节奏", "medium", 12,
        r"(立即|马上|限时|最后通牒|倒计时|今日内|24\s*小时内|逾期|紧急|速办|尽快|错过)",
        "诈骗者常用时间压力压缩你的判断空间，促使你在核实前行动。",
    ),
    SignalPattern(
        "authority", "冒充权威身份", "身份伪装", "high", 15,
        r"(公安|警察|检察院|法院|海关|税务|社保|银行客服|平台客服|官方客服|快递客服|运营商客服|领导|老师)",
        "冒充权威身份是典型诈骗手法，真实机构通常不会通过私聊索要资金或验证码。",
    ),
    SignalPattern(
        "payment", "涉及转账/垫付", "资金风险", "critical", 22,
        r"(转账|汇款|打款|保证金|解冻费|手续费|刷单|返现|垫付|充值|USDT|虚拟币|安全账户|验证资金)",
        "一旦对方要求你先付款、垫付或转入所谓安全账户，资金损失风险很高。",
    ),
    SignalPattern(
        "credential", "索要验证码/密码", "凭证风险", "critical", 24,
        r"(验证码|短信验证码|密码|身份证号|银行卡号|CVV|人脸识别|屏幕共享|远程控制)",
        "验证码、密码和银行卡信息不应通过聊天透露；索要这些信息通常意味着账号或资金风险。",
    ),
    SignalPattern(
        "threat", "威胁/恐吓", "心理压迫", "high", 16,
        r"(冻结|封号|起诉|逮捕|征信|拉黑|注销|影响子女|上门|拘留)",
        "以冻结、起诉或征信受影响等后果施压，是常见的恐吓型诈骗话术。",
    ),
    SignalPattern(
        "prize", "中奖/高额回报", "利益诱惑", "high", 16,
        r"(中奖|抽奖|红包|免费领取|返利|高额回报|稳赚|内幕|日入|月入|躺赚)",
        "异常高的收益承诺通常是诱饵；真实投资不会承诺稳赚不赔。",
    ),
    SignalPattern(
        "job_scam", "刷单/兼职诱导", "利益诱惑", "high", 20,
        r"(刷单|兼职|做任务|点赞|关注返利|投资导师|荐股|带单|博彩|下注)",
        "刷单返利、带单投资等模式常以小额返利建立信任，再诱导大额投入。",
    ),
    SignalPattern(
        "contact", "引导私聊/扫码", "渠道转移", "medium", 10,
        r"(点击链接|扫码|扫描二维码|添加微信|加微信|添加QQ|加QQ|私聊|下载APP|安装软件)",
        "将你引导到私聊、二维码或非官方 App，会绕过平台的安全提示和留痕机制。",
    ),
    SignalPattern(
        "personal", "索要个人/家庭信息", "隐私风险", "medium", 10,
        r"(家庭住址|学校|班级|父母|孩子|行程|航班|酒店|工作单位)",
        "过度收集个人和家庭信息可能用于精准诈骗或身份冒用。",
    ),
    SignalPattern(
        "romance", "情感操控", "心理操控", "medium", 9,
        r"(网恋|恋人|情感|杀猪盘|博彩平台)",
        "先建立情感信任再引导投资或转账，是杀猪盘等诈骗的常见路径。",
    ),
    SignalPattern(
        "tech_support", "冒充技术支持", "身份伪装", "high", 14,
        r"(远程协助|远程控制|屏幕共享|安全检测|系统异常|病毒|木马|修复漏洞)",
        "冒充客服或技术人员要求远程控制设备，可能直接导致账号和资金被操控。",
    ),
]


def analyze_text_signals(text: str) -> list[TextSignal]:
    value = text or ""
    found: list[TextSignal] = []
    seen: set[str] = set()
    for pattern in PATTERNS:
        match = re.search(pattern.regex, value, re.IGNORECASE)
        if not match:
            continue
        if pattern.id in seen:
            continue
        seen.add(pattern.id)
        snippet = match.group(0).strip()
        start = max(0, match.start() - 18)
        end = min(len(value), match.end() + 28)
        evidence = value[start:end].replace("\n", " ").strip()
        if len(evidence) > 90:
            evidence = evidence[:87] + "..."
        found.append(
            TextSignal(
                id=pattern.id,
                label=pattern.label,
                category=pattern.category,
                severity=pattern.severity,
                evidence=evidence or snippet,
                explanation=pattern.explanation,
                weight=pattern.weight,
            )
        )
    return found


def score_text_signals(signals: list[TextSignal]) -> int:
    if not signals:
        return 6
    score = 8 + sum(item.weight for item in signals)
    categories = {item.category for item in signals}
    if len(categories) >= 3:
        score += 8
    if len(signals) >= 5:
        score += 6
    return clamp(score)


def risk_from_text(text: str) -> tuple[int, str, list[TextSignal]]:
    signals = analyze_text_signals(text)
    score = score_text_signals(signals)
    return score, level_from_score(score), signals


def recommendations_for_signals(signals: list[TextSignal]) -> list[str]:
    ids = {item.id for item in signals}
    recommendations: list[str] = []
    if "credential" in ids:
        recommendations.append("不要向任何人提供验证码、密码、银行卡号或人脸识别信息。")
    if "payment" in ids or "job_scam" in ids:
        recommendations.append("停止转账、垫付或充值；已转账请立即联系银行并保留凭证。")
    if "authority" in ids or "threat" in ids:
        recommendations.append("通过官方 App、官网客服电话或线下网点独立核实身份，不要使用对方提供的联系方式。")
    if "contact" in ids:
        recommendations.append("不要点击陌生链接或扫描来源不明的二维码，改为手动输入官方域名。")
    if "prize" in ids:
        recommendations.append("对“稳赚、返利、中奖”保持警惕，不要为了领奖先支付任何费用。")
    if "tech_support" in ids:
        recommendations.append("拒绝陌生人远程控制设备；如已共享屏幕，立即断开并修改重要账号密码。")
    if "personal" in ids:
        recommendations.append("减少向陌生方透露学校、住址、行程和家庭成员信息。")
    if not recommendations:
        recommendations.append("未发现典型诈骗特征并不等于绝对安全，涉及资金或账号操作时仍应通过官方渠道核实。")
    recommendations.append("如已造成损失，请保留聊天记录、转账凭证并尽快报警或联系平台客服。")
    return recommendations
