from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
import json
import math
from pathlib import Path
import re
from typing import Any

import jieba

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "knowledge.json"
STOPWORDS = {
    "的", "了", "和", "是", "在", "我", "你", "他", "她", "它", "们", "吗",
    "呢", "怎么", "如何", "什么", "一个", "这个", "那个", "可以", "需要",
    "应该", "以及", "或", "与", "及", "对", "中", "被", "把", "请", "如果",
}


@dataclass
class KnowledgeDoc:
    id: str
    title: str
    category: str
    source: str
    content: str
    tags: list[str]
    tokens: list[str]


def tokenize(text: str) -> list[str]:
    raw = re.findall(r"[a-zA-Z0-9_]+|[\u4e00-\u9fff]+", text.lower())
    tokens: list[str] = []
    for chunk in raw:
        if re.fullmatch(r"[a-zA-Z0-9_]+", chunk):
            tokens.append(chunk)
        else:
            tokens.extend(jieba.lcut(chunk))
    return [token.strip() for token in tokens if token.strip() and token.strip() not in STOPWORDS and len(token.strip()) > 1]


class KnowledgeAgent:
    name = "Knowledge Agent"

    def __init__(self) -> None:
        self.docs = self._load_docs()
        self.doc_freq: Counter[str] = Counter()
        for doc in self.docs:
            for token in set(doc.tokens):
                self.doc_freq[token] += 1
        self.idf = {
            token: math.log((len(self.docs) + 1) / (freq + 0.5)) + 1
            for token, freq in self.doc_freq.items()
        }
        self.vectors = [self._vector(doc.tokens) for doc in self.docs]

    @staticmethod
    def _load_docs() -> list[KnowledgeDoc]:
        with DATA_PATH.open("r", encoding="utf-8") as handle:
            raw = json.load(handle)
        docs = []
        for item in raw:
            text = " ".join([item["title"], item["category"], " ".join(item.get("tags", [])), item["content"]])
            docs.append(KnowledgeDoc(
                id=item["id"],
                title=item["title"],
                category=item["category"],
                source=item.get("source", "Sentinel AI 安全知识库"),
                content=item["content"],
                tags=item.get("tags", []),
                tokens=tokenize(text),
            ))
        return docs

    def _vector(self, tokens: list[str]) -> dict[str, float]:
        counts = Counter(tokens)
        if not counts:
            return {}
        length = math.sqrt(sum((count * self.idf.get(token, 1.0)) ** 2 for token, count in counts.items()))
        if length == 0:
            return {}
        return {token: (count * self.idf.get(token, 1.0)) / length for token, count in counts.items()}

    @staticmethod
    def _cosine(left: dict[str, float], right: dict[str, float]) -> float:
        if not left or not right:
            return 0.0
        if len(left) > len(right):
            left, right = right, left
        return sum(value * right.get(token, 0.0) for token, value in left.items())

    def ask(self, question: str, top_k: int = 4) -> dict[str, Any]:
        query_tokens = tokenize(question)
        query_vector = self._vector(query_tokens)
        ranked = sorted(
            (
                (self._cosine(query_vector, vector), doc)
                for vector, doc in zip(self.vectors, self.docs)
            ),
            key=lambda item: item[0],
            reverse=True,
        )
        hits = [(score, doc) for score, doc in ranked if score > 0.015][:top_k]
        if not hits:
            return {
                "answer": "知识库暂未检索到足够相关的内容。你可以换一种说法，或先查看“网址安全”“诈骗识别”“账户安全”等分类；涉及正在发生的资金损失，请优先联系银行并报警。",
                "citations": [],
                "suggestions": self.suggestions(),
                "ai_mode": "retrieval",
                "limitations": ["回答仅基于本地安全知识库，未接入实时威胁情报或专业法律意见。"],
            }

        citations = [
            {
                "id": doc.id,
                "title": doc.title,
                "category": doc.category,
                "source": doc.source,
                "score": round(float(score), 4),
            }
            for score, doc in hits
        ]
        selected = [doc for _, doc in hits[:3]]
        parts = [f"根据安全知识库，关于“{question.strip()}”可以这样理解："]
        for index, doc in enumerate(selected, 1):
            parts.append(f"{index}. {doc.title}：{doc.content}")
        parts.append("以上内容用于日常防护参考；涉及正在发生的诈骗、账号被盗或资金损失，请同时联系平台官方客服、银行和警方。")
        return {
            "answer": "\n\n".join(parts),
            "citations": citations,
            "suggestions": self.suggestions(),
            "ai_mode": "retrieval",
            "limitations": [
                "知识库回答采用检索式生成，引用内容来自本地原创整理，不包含实时威胁情报。",
                "不同平台规则可能变化，具体处置请以官方最新说明为准。",
            ],
        }

    @staticmethod
    def suggestions() -> list[str]:
        return [
            "如何判断一条短信是不是诈骗？",
            "收到陌生链接应该先检查什么？",
            "重要账号应该怎样设置密码和多因素认证？",
            "发现被骗后第一时间应该做什么？",
            "公共 Wi-Fi 下哪些操作最危险？",
        ]
