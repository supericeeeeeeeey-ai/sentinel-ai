# Changelog

本项目遵循语义化版本；当前为参赛 MVP。

## [0.1.0] - 2026-11-18

### Added

- 多 Agent 分析编排：URL、文本、知识、体检、训练、报告。
- 网址安全检测：Punycode、IP、子域名、敏感词、短链接、端口、DNS 与可选信誉源。
- 诈骗信息识别：紧急催促、冒充权威、转账、验证码、威胁、中奖返利、远程控制等。
- 本地安全知识库：10 篇原创条目、jieba + TF-IDF 检索、引用来源。
- 个人安全体检：5 维度 10 题、总分、分维度得分、改进建议。
- 安全训练：5 个案例、即时判题、通关进度与已通关案例同步。
- 历史记录：筛选、完整详情、逐条删除。
- 设置与隐私页：运行模式、信誉源、数据库、隐私原则、可选配置。
- React 深色科技风控制台，8 个页面，响应式布局。
- 首页 AI 助手快捷提问入口。
- FastAPI SPA 回退，`/url`、`/text` 等前端路由可直接访问。
- Playwright 浏览器验收与 8 张产品截图。
- 码道 CodeArts Agent 协作任务：`backend/tests/test_meta.py`，`1 passed`。
- Dockerfile 与 docker-compose.yml（未实机验证）。

### Changed

- 训练进度接口新增 `completed_case_ids`，前端可显示历史已通关案例。
- 知识助手隐藏原始 TF-IDF 相似度百分比，避免误解。
- 测试使用独立临时 SQLite，避免污染开发数据。

### Fixed

- 修复 `URLValidationError` 继承 `ValueError` 导致私有 IP 异常被内部捕获的问题。
- 修复 Punycode + 敏感关键词组合风险分不足的问题。
- 修复测试打桩路径，改为 `app.agents.url_agent.check_reputation`。
- 修复前端 Tailwind 环境类型缺失导致的 TypeScript 构建失败。
- 修复 UTC 时间未带时区标记、前端显示晚 8 小时的问题。

### Security

- URL 分析不抓取目标网页，避免 SSRF 和恶意脚本执行。
- 拒绝 localhost、私有/保留 IP、userinfo、非法协议。
- 密钥仅从环境变量读取，不写入数据库、日志或 Git。
- 风险分数由确定性规则计算，LLM 仅负责解释。

### Tests

- 后端：**19 passed**。
- 前端：`tsc --noEmit && vite build` 通过。
- 浏览器：8 个页面真实 API 交互通过，无 console/page error。

### Known Issues

- 演示环境 DNS 返回 `198.18.0.0/15`，需设置 `SENTINEL_ENABLE_DNS_CHECK=false` 才能分析普通域名。
- Docker 未在当前开发机验证。
- 默认未配置外部 LLM 与信誉源。
