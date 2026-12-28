# Git Log

- 2026-12-26: Applied CloudBase OSIntel schema and imported 9,918 six-cancer snapshot rows; verified per-cancer counts and public JS SDK read. Added consent-gated chat text sync without profile/LLM key fields. Lint, seed validation and build passed. No commit or push yet.

- 2026-12-26: Verified the new CloudBase environment and updated architecture, P0 auth/database tasks, decision log and handoff with its current plan/provider/runtime state. Docs only; no provider, DB, API, Firebase backup, commit, push or deployment changes.

- 2026-12-26: Local CloudBase target and session handling updated, no push or deployment.

- 2026-12-26: Consolidated P0 task checklist and corrected the handoff's overbroad privacy statement. Documentation only, uncommitted.

- 2026-12-26: Recorded P0-07/P0-08 priorities and execution breakdown locally; no data imported and no deployment.

- 2026-12-26: 补充 Unified Trials MCP 初始化与增量采集的核查证据和迁移要求，未复制数据或修改外部项目。

- 2026-12-26: 更新隐私设计边界并新增整体架构图，记录聊天画像字段传输缺口；未提交。

- 2026-12-26: Recorded and corrected the overseas Firebase access, regional data and backup direction. No cloud data or rules changed.

- 2026-12-26: 记录只读数据库脚本检查与 MySQL/TDSQL-C 架构纠正。未执行数据库变更。

- 2026-12-26: 在未提交工作区补充 CloudBase 登录环境选择和架构取舍记录。

- 2026-06-25: Initial repository documentation and contributor guide added.
- 2026-06-25: `46f472a` recorded the first saved version of the repository.
- 2026-06-25: `docs/superpowers/specs/2026-06-25-aistudio-autonomous-basis-design.md` captured the自治化 first-round design.
- 2026-06-25: `docs/superpowers/plans/2026-06-25-aistudio-autonomous-basis.md` captured the first implementation plan.
- 2026-06-25: `docs/superpowers/specs/2026-06-25-independent-deployment-v1-design.md` captured the independent deployment design.
- 2026-06-26: Supabase schema contract and migration scaffolding were added for the resource and news layers.
- 2026-06-26: Shared LLM registry, KNOWS news refresh, Three.js globe, and overlay tier cleanup were implemented.
- 2026-06-26: Visual refinement pass reduced the purple/teal demo styling, normalized the AI Elements and chat overlays, and preserved export/config flows.
- 2026-06-28: Branch `personalized-osintel` opened; added the personalized OSINTel design spec, research adapters (Europe PMC + ClinicalTrials.gov), zero-hallucination verifier, `/api/personal/*` routes, and the "My" tab (MyPersonalView).
- 2026-06-28: Added the shared KnowS evidence client + `/api/knows/*` routes, the global floating AI chatbot, server-side OpenAI-compatible LLM config with translation, and local username/password auth (`/api/auth/*`) with `.env` default credentials.
- 2026-07-02: Hardened issue #10 mock-audit runtime modes.
- 2026-12-25 (uncommitted): Started Plan 007 P0 implementation; hardened API/news modes and citation copy, removed patient-profile cloud sync and default local auth, added explicit minimal-field research consent, and upgraded audited dependencies. `npm run lint` and `npm run build` pass; no commit or deployment was made.
- 2026-12-26: Fetched `origin/main` for the requested update check; it remains at `877773e`, matching local HEAD. No merge or working-tree change occurred.
- 2026-12-26: Read-only EdgeOne verification confirmed automatic production deployment from `main` to the static Vite `dist` output. Target-domain API GETs return SPA HTML; no runtime mapping or production setting was changed.
- 2026-12-26: Pre-push dry-run, lint, build, and all 178 tests passed on Node 22.19. The isolated 1,000-item scoring and filter/pagination baselines passed at 3.5 ms each; npm reported non-blocking Firebase transitive engine warnings.
- 2026-12-26: Local built-server smoke returned JSON 200 for `/api/health` and JSON 404 for an unknown API route.
- 2026-12-26: Recorded the validated P0 implementation in a local commit after the user authorized pushing once dry-run and performance checks passed.
- 2026-12-26: Pushed `98e8624` to `origin/main`; EdgeOne deployment `dp5pu4950n5v` completed. The static app is updated, while API paths still return the SPA HTML.
- 2026-12-26: Local work only. Ignore Firebase credentials, bootstrap snippet and CLI logs, restrict Vite file serving and support grouped Web Auth overrides.
- 2026-12-26: Local Firebase Auth and Firestore preferences integration, project alias and rules. No release of this change.
- 2026-12-26: Recorded free-tier design and network observations locally. No new deployment.
- 2026-12-26: Local regional login implementation. Database and rules provisioned separately. No Git push or frontend deployment.

- 2026-12-26 · 首页展示服务端 refreshedAt，外观偏好 osintel.theme 默认跟随系统。临床页在本机按来源、国家地区、靶点主题和状态交叉筛选，按展示日期倒序。EgoLite 本地演示模式验证四项组合 7 条，重置 9,918 条。完整数据仍按千条分页拉取后筛选。此次仅本地修改。

- 2026-12-26 · 本地界面修改，新增 src/components/ToolDock.tsx，包含前一轮未提交的主题和筛选调整。未推送。


### 2026-12-26 · 交互配色

本地工作区更新交互样式和组件，未提交或推送。 参见[配色规范](../design/interaction-colors.md)。

- 2026-12-26 · OSINTFeedView 恢复默认展示动态地球，未推送。

### 2026-12-26 · 公开内容翻译与药物证据

本地新增双语药物数据、混元和本机翻译适配器及测试，更新前端依赖和视图。尚未推送。 参见[设计与核验记录](../design/languages-and-therapy-evidence.md)。

### 2026-12-26 · 热点新药联动、中心临床库多渠道同步与 PDAC 新闻质量排序

整理提交并推送近期全部已完成工作（交互配色统一、首页地球恢复、i18next 与本机翻译、20 项胰腺癌药物证据及 9,918 条临床试验联动、中心数据库设计文档与 `v1_public_trials` 视图迁移、内化 4 渠道适配器与 CloudBase 直写、GitHub Actions 每 12 小时增量同步、PDAC 新闻时效与质量排序）。

- 2026-12-27 Harden scheduled trial writes and preserve domestic cursors，校验前置并限制调度参数。

- 2026-12-27 近 30 天演示搜索快照，新闻日期滑条与双语显示，增加日期和本机翻译权限测试。

- 2026-12-27 集成 GLM-4.7-Flash 公开新闻预译与按需翻译，增加译文约束和隐私测试。

- a4c5fd7 增量新闻，bd937d0 试验翻译与单行校验。后续集成首页 RSS、试验按页预译和 CloudBase 按需翻译。

- 1c9760c 集成实时翻译和试验按页预译。后续增加静态快照自动发布。

- 3d3a1ff 修复资源雷达三向联动，升级 7 套双语诊疗指南并配置 GitHub Actions 月度自动核验同步。

- d3343be 扩展中国新增医院与 6 大高通量中心 `👑` 标识，纳入美德日韩荷意法英 8 国胰腺肿瘤旗舰中心并完成 EdgeOne 线上实测验收。

- 2026-12-28 国内邮箱登录和注册入口、验证码状态处理与地区隔离渲染测试。本地验证通过，生产配置待核对。

- 2026-12-28 24473ae 部署生产邮箱表单后发现 CloudBase 权限阻塞，增加分段令牌启用条件。

- 2026-12-28 国内邮箱模块更新。本地变更涉及 src/lib/cloudEmailAuth.ts、src/components/UserAuth.tsx 和 tests/email-auth.test.mjs。新增已注册邮箱验证码登录，分离本地测试密码，保留一键演示。

- 2026-12-28 CloudBase HTTP 测试。新增 scripts/edgeone-auth-probe/ 本地连通性测试和复现说明。未推送或部署。

- 2026-12-28 EdgeOne 国内站验证。核对国内站并完成官方 makers dev 测试。整理 CLI 自动追加的 .gitignore 条目，保留 .edgeone/ 与 .tef_dist/ 忽略规则。无推送、发布。

- 2026-12-28 同源认证。新增 edge-functions/api/auth.js、src/lib/edgeEmail.ts、tests/edge-email.test.mjs，修改账号分区、登录表单、应用会话恢复与环境变量样例。本地改动未提交。

- 2026-12-29 以 37d2bde 为基线发布 EdgeOne 同源邮箱认证、回归测试及隔离诊断工具。未加入本地环境文件。
