# Sentinel AI 架构设计

## 1. 总体架构

```mermaid
flowchart LR
    U[用户] --> F[React + Vite 前端]
    F -->|/api| A[FastAPI 路由层]
    A --> O[Orchestrator]
    O --> UA[URL Agent]
    O --> TA[Text Agent]
    O --> KA[Knowledge Agent]
    O --> AA[Assessment Agent]
    O --> TRA[Training Agent]
    UA --> R[确定性风险规则]
    TA --> R
    UA --> REP[可选信誉源]
    KA --> KB[(本地知识库)]
    AA --> AD[(体检题库)]
    TRA --> TD[(训练案例)]
    A --> DB[(SQLite)]
    UA --> LLM[可选 LLM 解释层]
    TA --> LLM
    KA --> LLM
```

设计原则：

1. **确定性优先**：风险分数和等级由规则计算。
2. **可解释**：每个信号都带证据、类别、严重程度和说明。
3. **隐私优先**：不抓取目标网页，记录本机保存，可删除。
4. **可选增强**：LLM 与信誉源不配置时，核心功能仍完整可用。

## 2. 后端分层

```text
backend/app/
├─ api/            HTTP 路由与请求/响应映射
├─ agents/         领域分析与编排
├─ core/           风险规则、URL 安全、文本信号、信誉源、LLM
├─ data/           原创知识库、体检题目、训练案例
├─ database.py     SQLAlchemy 模型与会话
├─ schemas.py      Pydantic 请求/响应模型
├─ config.py       环境变量配置
└─ main.py         FastAPI 入口、CORS、SPA 回退
```

### 2.1 Agent 职责

| Agent | 职责 | 关键输出 |
| --- | --- | --- |
| `UrlAgent` | 解析 URL 结构、可疑特征、信誉信号 | 风险分、信号、建议、事实 |
| `TextAgent` | 匹配诈骗话术与资金/凭据动作 | 风险分、命中话术、建议 |
| `KnowledgeAgent` | jieba + TF-IDF 检索本地知识 | 回答、引用、限制 |
| `AssessmentAgent` | 体检评分与建议生成 | 总分、分维度分、建议 |
| `TrainingAgent` | 案例判题与解释 | 正误、正确答案、解释 |
| `Orchestrator` | 统一编排和结果结构 | `AgentResult` |

### 2.2 分析结果模型

所有检测结果共享以下结构：

```json
{
  "risk_score": 0,
  "risk_level": "low|medium|high|critical",
  "summary": "结论摘要",
  "signals": [],
  "recommendations": [],
  "verified_facts": [],
  "ai_inferences": [],
  "limitations": [],
  "ai_mode": "rule_based|llm+rule",
  "metadata": {}
}
```

前端据此将“事实、推断、边界”分开展示，避免把模型解释误当成已验证结论。

## 3. 风险评分

### 3.1 等级阈值

| 分数 | 等级 |
| --- | --- |
| 0–24 | 低风险 `low` |
| 25–49 | 中风险 `medium` |
| 50–74 | 高风险 `high` |
| 75–100 | 严重风险 `critical` |

### 3.2 URL 信号示例

- Punycode / 同形字域名（22 分）
- 直接使用 IP 地址（16 分）
- 子域名层级过多（10 分）
- 域名过长（6 分）
- 高风险/廉价顶级域（10 分）
- 敏感诱导词（最高 12 分）
- 短链接（10 分）
- 非标准端口（5 分）
- 域名未解析（10 分）
- 信誉源恶意命中（40 分）

组合加权：例如 Punycode + 敏感词额外 +12 分。无信誉源时，多项结构信号即可达到严重风险。

### 3.3 文本信号示例

- 紧急催促：限时、逾期、立即、冻结
- 冒充权威：客服、公检法、老师、领导
- 资金动作：转账、垫付、安全账户、汇款
- 凭据风险：验证码、密码、银行卡
- 威胁恐吓：起诉、逮捕、冻结、处罚
- 中奖返利：中奖、返现、稳赚、刷单
- 远程控制：下载 App、共享屏幕、远程协助

规则结果可解释，且每个信号会附带命中的原文证据。

## 4. URL 安全控制

`core/security.py` 在分析前执行：

1. 仅允许 `http` / `https`。
2. 限制长度 2048 字符，拒绝空白字符。
3. 拒绝 userinfo（`user:pass@host`）。
4. 拒绝 `localhost`、`.local`、`.internal`、`.home.arpa` 等内部域名。
5. 拒绝私有、保留、回环、链路本地 IP。
6. 可选 DNS 解析并校验所有返回地址均为公网地址。
7. **不发起 HTTP 请求，不抓取页面内容**，从设计上规避 SSRF 与恶意脚本执行。

DNS 校验可通过 `SENTINEL_ENABLE_DNS_CHECK` 控制；生产环境应保持开启。演示环境若 DNS 被代理到保留网段，可临时关闭，但 URL 结构和规则分析仍然生效。

## 5. 信誉源与 LLM

### 5.1 信誉源

- `none`：默认，仅本地规则。
- `urlhaus`：查询公开 URLhaus 数据。
- `google_safe_browsing`：需要 API Key。

只在启用时发送标准化后的 URL，不发送页面内容或用户身份信息。

### 5.2 LLM

- OpenAI 兼容接口，环境变量注入 `BASE_URL`、`API_KEY`、`MODEL`。
- 仅用于改善摘要和解释文本。
- 超时、异常或未配置时自动回退到规则模板。
- `ai_mode` 字段指示当前模式。

## 6. 数据模型

```text
analysis_records
├─ id
├─ kind (url|text)
├─ input_value
├─ risk_score
├─ risk_level
├─ summary
├─ details_json   # signals / recommendations / facts / inferences / metadata
├─ ai_mode
└─ created_at

assessment_records
├─ id
├─ overall_score
├─ level
├─ category_scores_json
├─ recommendations_json
├─ answers_json
└─ created_at

training_records
├─ id
├─ case_id
├─ option_id
├─ correct
├─ score
└─ created_at
```

数据库默认 `backend/sentinel.db`。测试使用独立临时数据库，避免污染开发数据。

## 7. API 一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查与 AI 模式 |
| GET | `/api/settings/status` | 运行配置与隐私说明 |
| GET | `/api/dashboard` | 总览统计、风险分布、最近记录 |
| POST | `/api/analyze/url` | 网址分析 |
| POST | `/api/analyze/text` | 文本分析 |
| GET | `/api/history` | 历史记录，支持 kind/limit |
| GET | `/api/history/{id}` | 单条详情 |
| DELETE | `/api/history/{id}` | 删除记录 |
| POST | `/api/knowledge/ask` | 知识库问答 |
| GET | `/api/knowledge/suggestions` | 建议问题 |
| GET | `/api/assessment/questions` | 体检题目 |
| POST | `/api/assessment/submit` | 提交体检 |
| GET | `/api/assessment/latest` | 最近体检 |
| GET | `/api/training/cases` | 训练案例 |
| POST | `/api/training/submit` | 提交答案 |
| GET | `/api/training/progress` | 学习进度与已通关案例 |

FastAPI 自带 `/docs` 交互式文档。

## 8. 前端架构

- React Router 8 个路由页面。
- `src/lib/api.ts` 统一封装请求、错误与类型。
- 共享组件：`AnalysisResultView`、`SignalCard`、`RiskBadge`、`ScoreRing`、`StatCard` 等。
- 深色科技风设计系统：深海军蓝背景、青色强调、玻璃面板、适量动效。
- 生产构建由 FastAPI 托管，非 `/api` 路径回退到 `index.html`。

## 9. 部署

### 本地

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

### 容器

`Dockerfile` 使用多阶段构建：Node 构建前端，Python 运行 FastAPI，并复制 `frontend/dist`。`docker-compose.yml` 暴露 8000 端口并挂载 `/data`。

> 当前开发机未安装 Docker，容器方案未做本地运行验证。

## 10. 测试策略

- 安全测试：私网 IP、userinfo、非法协议、Punycode。
- Agent 测试：高风险文本、正常文本、知识引用、体检满分、训练判题。
- API 测试：健康检查、文本分析、知识、体检、训练。
- 前端：`tsc --noEmit` + Vite 生产构建。
- 浏览器验收：Playwright 驱动真实 Chrome，验证 8 个页面与真实 API 交互。
