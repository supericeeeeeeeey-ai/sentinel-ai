# Sentinel AI 任务清单

## 1. 已完成

| ID | 任务 | 负责 | 验收 |
| --- | --- | --- | --- |
| S-01 | 确定产品定位与 MVP 范围 | Codex | 功能清单与演示流程 |
| S-02 | 实现 URL 安全校验与风险规则 | Codex | 私网/IP/Punycode 测试通过 |
| S-03 | 实现文本诈骗话术识别 | Codex | 高风险/正常文本测试通过 |
| S-04 | 实现知识库检索与引用 | Codex | 引用条目可追溯 |
| S-05 | 实现 5 维安全体检 | Codex | 10 题评分与建议 |
| S-06 | 实现 5 个训练案例与进度 | Codex | 判题、进度接口 |
| S-07 | FastAPI API 与 SQLite 持久化 | Codex | 16 个 API 路径可用 |
| S-08 | React 8 页面与设计系统 | Codex | TypeScript + Vite 构建通过 |
| S-09 | 首页 AI 快捷提问 | Codex | 跳转知识助手并预填问题 |
| S-10 | SPA 回退与静态托管 | Codex | `/url` 等路由 200 |
| S-11 | 真实 API 演示数据 | Codex | 7 条检测 / 1 次体检 / 4 个训练 |
| S-12 | Playwright 浏览器验收 | Codex | 8 张页面截图，无前端错误 |
| S-13 | 项目文档与部署文件 | Codex | README/ARCHITECTURE 等 |

## 2. 码道协作任务

| 项目 | 内容 |
| --- | --- |
| 工具 | 华为云码道 CodeArts Agent（桌面端 Space） |
| 任务 | 新增 `backend/tests/test_meta.py`，验证 `GET /api/settings/status` 的字段 |
| 约束 | 只新增该测试文件，不修改其他文件 |
| 执行结果 | `cd backend && ../.venv/Scripts/python.exe -m pytest tests/test_meta.py -q` → **1 passed** |
| 变更产物 | `backend/tests/test_meta.py`（唯一新增/变更文件） |
| 截图 | `docs/codearts-worksession.png` |
| 独立复核 | Codex 复跑全量测试 **19 passed** |

码道输出摘要：

```text
已完成。
新增文件: backend/tests/test_meta.py (唯一新增/变更的文件)
测试内容:
- GET /api/settings/status 返回 200
- ai_mode 属于 {"rule_based", "llm+rule"}
- privacy 为非空字符串列表
- database 为非空字符串
- reputation_provider 字段存在且为字符串
运行结果: 1 passed
```

## 3. 待办（比赛前）

| ID | 任务 | 优先级 | 说明 |
| --- | --- | --- | --- |
| P-01 | 准备 3 分钟演示讲稿 | 高 | 按 PROJECT.md 演示脚本排练 |
| P-02 | 准备答辩 PPT | 高 | 可复用 docs/screenshots 截图 |
| P-03 | 现场网络与 DNS 预检 | 高 | 必要时使用 `SENTINEL_ENABLE_DNS_CHECK=false` |
| P-04 | 备份演示数据库 | 中 | 复制 `backend/sentinel.db` 作为演示备份 |
| P-05 | 确认提交格式与截止时间 | 高 | 以比赛官方通知为准 |

## 4. 可选增强

| ID | 任务 | 预估 | 价值 |
| --- | --- | --- | --- |
| O-01 | 浏览器插件 | 2–3 天 | 降低使用门槛 |
| O-02 | 校园定制题库 | 1–2 天 | 强化校园场景 |
| O-03 | URLhaus 信誉源联调 | 0.5 天 | 提升检测覆盖 |
| O-04 | 本地小模型 | 3–5 天 | 进一步保护隐私 |
| O-05 | Docker 实机验证 | 0.5 天 | 提升部署可信度 |
