# Sentinel AI

**AI 驱动的个人数字安全助手**：检查可疑网址、识别诈骗话术、检索安全知识、完成个人安全体检，并用真实案例练习风险判断。

Sentinel AI 的核心原则是 **“规则负责结论，AI 负责解释”**：风险分数和等级由确定性规则计算，可选的大模型只用于润色说明，不会覆盖风险判断。

![Sentinel AI 安全总览](docs/screenshots/dashboard.png)

## 核心能力

- **网址安全检测**：解析域名结构、Punycode、敏感诱导词、异常端口与可选信誉源；不抓取目标网页，避免 SSRF 和恶意脚本执行。
- **诈骗信息识别**：识别紧急催促、冒充权威、转账垫付、验证码索取、中奖返利、远程控制等高频话术。
- **AI 安全知识助手**：基于 10 篇原创安全知识做本地检索，回答附带可追溯引用。
- **个人安全体检**：5 个维度、10 道题，输出总分、分维度得分与改进建议。
- **安全知识训练**：5 个真实场景案例，即时判题并记录学习进度。
- **历史记录**：本机 SQLite 留存，支持筛选、查看完整依据和逐条删除。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | React 19、TypeScript、Vite 6、Tailwind CSS 3、Lucide Icons |
| 后端 | FastAPI、Pydantic、SQLAlchemy 2、SQLite |
| 分析 | 多 Agent 编排、确定性风险规则、TF-IDF 知识检索、可选 OpenAI 兼容 LLM |
| 测试 | Pytest、FastAPI TestClient |

## 快速开始

### 1. 后端

```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\python.exe -m pip install -r requirements.txt
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. 前端

开发模式（Vite 代理 `/api` 到 8000 端口）：

```powershell
cd frontend
npm install
npm run dev
```

打开 `http://127.0.0.1:5173`。

已构建前端时，也可以一键启动演示：

```powershell
.\run-demo.ps1 -DisableDnsCheck
```

构建后由后端统一提供：

```powershell
cd frontend
npm run build
```

重启后端后访问 `http://127.0.0.1:8000`，`/url`、`/text` 等前端路由由 SPA 回退处理。

## 测试

```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -q
```

当前结果：**19 passed**。测试使用独立临时 SQLite，不会污染开发数据。

## 可选配置

复制 `.env.example` 为 `.env`，按需配置。所有变量使用 `SENTINEL_` 前缀：

| 变量 | 说明 |
| --- | --- |
| `SENTINEL_LLM_BASE_URL` | OpenAI 兼容接口地址；留空则只用规则解释 |
| `SENTINEL_LLM_API_KEY` | 模型密钥，只从环境变量读取 |
| `SENTINEL_LLM_MODEL` | 模型名称 |
| `SENTINEL_REPUTATION_PROVIDER` | `none` / `urlhaus` / `google_safe_browsing` |
| `SENTINEL_ENABLE_DNS_CHECK` | 是否校验域名解析到公网地址，默认 `true` |
| `SENTINEL_DATABASE_URL` | 数据库连接串，默认 `sqlite:///./sentinel.db` |

> 若本地 DNS 被代理或校园网统一解析到保留网段，演示时可临时设置 `SENTINEL_ENABLE_DNS_CHECK=false`；生产环境应保持开启。本次演示环境即因 DNS 返回 `198.18.0.0/15` 而使用了该演示开关，其余 URL 防护逻辑仍然生效。

## 项目结构

```text
sentinel-ai/
├─ backend/
│  ├─ app/
│  │  ├─ agents/          # URL、文本、知识、体检、训练、报告 Agent
│  │  ├─ api/             # FastAPI 路由
│  │  ├─ core/            # 风险规则、URL 安全、信誉源、LLM 客户端
│  │  ├─ data/            # 原创知识库、体检题目、训练案例
│  │  ├─ database.py      # SQLAlchemy 模型
│  │  ├─ main.py          # 应用入口与 SPA 回退
│  │  └─ schemas.py       # Pydantic 模型
│  └─ tests/              # 19 项测试
├─ frontend/
│  ├─ src/pages/          # 8 个页面
│  ├─ src/components/     # 设计系统组件
│  └─ dist/               # 生产构建产物
├─ docs/
│  ├─ screenshots/        # 产品截图
│  └─ codearts-worksession.png
├─ Dockerfile
└─ docker-compose.yml
```

## 安全与隐私

- 网址分析只解析 URL 本身，**不会访问或抓取目标网页**。
- 拒绝 `localhost`、私有 IP、保留地址、userinfo 和非法协议。
- 检测记录默认保存在本机 SQLite，可逐条删除。
- 密钥只从环境变量读取，不写入数据库、日志或 Git。
- 风险分数由规则决定，模型输出仅作为解释层。

## 码道协作记录

本项目采用 Codex 完成主体开发，CodeArts Agent 承担一个独立、低风险的后端测试任务：新增 `backend/tests/test_meta.py`，验证 `GET /api/settings/status` 的 `ai_mode`、`privacy`、`database` 与 `reputation_provider` 字段。码道执行结果为 **`1 passed`**，且未修改其他文件。

![CodeArts Agent 工作记录](docs/codearts-worksession.png)

## 已知限制

- 本项目是参赛 MVP，不替代专业安全审计、法律意见或官方举报渠道。
- 默认未配置外部信誉源和大模型；检测、体检、训练功能仍完整可用。
- Docker 文件已提供，但当前开发机未安装 Docker，**未做容器运行验证**。
- 风险规则覆盖高频场景，不能保证识别所有新型诈骗。

## 更多文档

- [项目说明](PROJECT.md)
- [架构设计](ARCHITECTURE.md)
- [开发计划](DEVELOPMENT_PLAN.md)
- [任务清单](TASKS.md)
- [变更记录](CHANGELOG.md)
