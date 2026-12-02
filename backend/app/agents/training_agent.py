from __future__ import annotations

import json
from pathlib import Path
from typing import Any

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "training.json"


class TrainingAgent:
    name = "Security Training Agent"

    def __init__(self) -> None:
        with DATA_PATH.open("r", encoding="utf-8") as handle:
            self.data = json.load(handle)
        self.cases = list(self.data["cases"])
        self.case_map = {item["id"]: item for item in self.cases}

    def public_cases(self) -> list[dict[str, Any]]:
        return [
            {
                "id": case["id"],
                "title": case["title"],
                "scenario": case["scenario"],
                "question": case["question"],
                "category": case["category"],
                "difficulty": case["difficulty"],
                "options": [{"id": option["id"], "label": option["label"]} for option in case["options"]],
            }
            for case in self.cases
        ]

    def submit(self, case_id: str, option_id: str) -> dict[str, Any]:
        case = self.case_map.get(case_id)
        if case is None:
            raise ValueError("训练案例不存在。")
        selected = next((option for option in case["options"] if option["id"] == option_id), None)
        if selected is None:
            raise ValueError("选项无效。")
        correct_option = next(option for option in case["options"] if option.get("correct"))
        is_correct = bool(selected.get("correct"))
        return {
            "correct": is_correct,
            "correct_option_id": correct_option["id"],
            "explanation": case["explanation"],
            "score": 100 if is_correct else 0,
            "case_title": case["title"],
        }
