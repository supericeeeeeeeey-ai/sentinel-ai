from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from ..core.risk import security_level_from_score

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "assessment.json"


class AssessmentAgent:
    name = "Security Assessment Agent"

    def __init__(self) -> None:
        with DATA_PATH.open("r", encoding="utf-8") as handle:
            self.data = json.load(handle)
        self.categories = list(self.data["categories"])
        self.questions = list(self.data["questions"])
        self.question_map = {item["id"]: item for item in self.questions}

    def get_questions(self) -> dict[str, Any]:
        public = []
        for question in self.questions:
            public.append({
                "id": question["id"],
                "category": question["category"],
                "text": question["text"],
                "options": [{"id": option["id"], "label": option["label"]} for option in question["options"]],
            })
        return {"categories": self.categories, "questions": public}

    def evaluate(self, answers: dict[str, str]) -> dict[str, Any]:
        if len(answers) < len(self.questions):
            missing = len(self.questions) - len(answers)
            raise ValueError(f"还有 {missing} 道题未作答，请完成全部题目后再提交。")

        category_values: dict[str, list[int]] = {category: [] for category in self.categories}
        for question in self.questions:
            question_id = question["id"]
            option_id = answers.get(question_id)
            if not option_id:
                raise ValueError(f"题目 {question_id} 未作答。")
            option = next((item for item in question["options"] if item["id"] == option_id), None)
            if option is None:
                raise ValueError(f"题目 {question_id} 的选项无效。")
            score = int(option.get("score", 0))
            category_values.setdefault(question["category"], []).append(score)

        category_scores: dict[str, int] = {}
        for category, values in category_values.items():
            if not values:
                continue
            average = sum(values) / len(values)
            category_scores[category] = round(average / 4 * 100)

        overall = round(sum(category_scores.values()) / len(category_scores)) if category_scores else 0
        level = security_level_from_score(overall)
        recommendations = self._recommendations(category_scores, overall)
        return {
            "overall_score": overall,
            "level": level,
            "category_scores": category_scores,
            "recommendations": recommendations,
            "answered_count": len(answers),
            "total_questions": len(self.questions),
        }

    @staticmethod
    def _recommendations(category_scores: dict[str, int], overall: int) -> list[str]:
        recommendations: list[str] = []
        if category_scores.get("账户安全", 100) < 70:
            recommendations.append("优先为邮箱、支付和主要社交账号开启多因素认证，并检查异常登录设备。")
        if category_scores.get("密码管理", 100) < 70:
            recommendations.append("停止在多个平台复用密码，使用密码管理器为重要账号生成独立强密码。")
        if category_scores.get("网络使用", 100) < 70:
            recommendations.append("公共网络下避免登录支付和网银；陌生链接先核对域名，再从官方入口访问。")
        if category_scores.get("隐私保护", 100) < 70:
            recommendations.append("按最小必要原则管理 App 权限，社交平台避免暴露住址、学校和实时行程。")
        if category_scores.get("风险认知", 100) < 70:
            recommendations.append("遇到转账、验证码、共享屏幕或“安全账户”要求时，先停止操作并独立核实。")
        if overall >= 85:
            recommendations.append("整体安全习惯良好，建议定期检查账号登录设备、备份和恢复方式。")
        recommendations.append("每 3-6 个月复查一次重要账号的密码、绑定的手机号和邮箱，以及多因素认证状态。")
        return recommendations
