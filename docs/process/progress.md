- 2026-12-26: 完成前端业务 -> 存储与表 -> 业务的两轮映射，新增 `docs/design/frontend-data-contract-2026-12-26.md`。当时发现 imported trials 尚未接入临床 UI，后续已接入只读分页页；资源地图有 DB 优先读取接线但仍回退，RSS/feed 当前走文件缓存、报告/Watchdog 有 mock 或 local-only 状态；明确不创建画像、LLM 配置/API key、用户查询表。更新 schema registry 去掉旧的假设表并分离 deployed/proposed。
- 2026-12-26: 只读复核上游权利门禁：`xyb-trials-site` 是 private 且根目录无 LICENSE，公开再分发权仍待用户确认；此前 public OSIntel commit 已包含快照，此轮未新增发布。MCP 本地配置无 `trialDatabase`；检查到 CTV 1,434 rows、ChiCTR 专病 corpus 468 rows、另一个 MCP corpus 1-row placeholder，都不足以证明六癌种完整基线。已把 `RMC-6236-304` 卡片字段、6 癌种非空覆盖率、hash/cursor/transaction/发布流程写入设计文档和 Plan 007。未改线上数据库、未运行采集或发布。
# Progress

- 2026-12-26: CloudBase P0-07b delivered to environment `adequate-crane-d9g1u83s670d801d0`: applied 11-table/16-policy PostgreSQL migration, imported the 2026-12-21 seed snapshot (1,175 pancreatic, 3,119 lung, 940 ovarian, 3,316 breast, 444 biliary, 924 gastric; 9,918 total), confirmed per-disease unique registry keys, and fetched all 9,918 rows using the public CloudBase JS SDK in pages. CloudBase email/password is enabled; package usage after import shows 0.09/3,000 resource points. Chat profile details were removed from the welcome/API transcript; CloudBase chat-body persistence now requires a separate checkbox consent and excludes profile/config/key fields. Lint, seed tests (2/2), and production build pass. User-authenticated consent write/withdraw and CloudBase resource usage after import remain unverified; API runtime, collectors and schedules remain open.

- 2026-12-26: CloudBase follow-up verified the new environment in the current Tencent account. Experience plan shows 3,000 resource points, 0 used, expiry 2027-06-26. Email/password, Google and GitHub are disabled. PostgreSQL management/document database entry points are visible but database provisioning, capacity, permissions and free operation are unverified. The static hosting project list is empty; the HTTP gateway lists invocation and traffic billing. Updated the architecture and P0 auth/database tasks. No provider, database, API, hosting or backup resources were changed.

- 2026-12-26: Earlier CloudBase Web SDK change still uses getSession and rejects anonymous sessions. Local lint/build previously passed, but provider setup and real sign-in are not verified.

- 2026-12-26: Consolidated the requested privacy fix, production API gap, clinical baseline, domestic collectors, source cursors/history, CloudBase assessment and manual/12-hour publication into the current P0 checklist. No implementation or deployment was performed in this documentation pass.

- 2026-12-26: Elevated Unified Trials MCP clinical data bootstrap and independent incremental update to P0-07/P0-08 with a detailed work breakdown and acceptance conditions.

- 2026-12-26: 重新核查 Unified Trials MCP 与 xyb-trials-site。确认六癌种站点快照计数及 2026-12-21 游标；核查 MCP 九数据通道、维护工具及同步状态，确认站点周任务依赖本地 MCP 和可选 Mini API。修正架构文档，把 MCP 采集与增量逻辑迁入 OSIntel 列为关键工作，未执行数据复制。

- 2026-12-26: 核对隐私设计和实际代码，发现聊天欢迎消息可能将突变、城市及治疗方案作为历史发送至 API；记录为待修复缺口。新增整体架构图，区分当前实现和规划，未改动运行代码。

- 2026-12-26: User clarified Firebase is intended for overseas access and authentication, with regional data placement and backup considered against residency requirements. No regional data replication or backups have been created; scope and data handling remain to be specified.

- 2026-12-26: 只读检查小胰宝知识小程序数据库 SQL、数据模型及访问层。项目记录显示 `xyb-xxj-d2g1yywyo09431ad8` 使用 MySQL 8.0 / TDSQL-C，云函数使用 `models.$runSQL()`；该数据库包含既有业务表，且历史上发生数据模型注册覆盖表结构事故。未连接或更改远端数据库，尚未核实实例容量及免费期限。

- 2026-12-26: 按用户选择记录国内 CloudBase 登录环境「小胰宝知识小程序」及其环境 ID。架构评估指出生产 API、国内登录、临床快照和独立增量采集仍需实现或验收；本次未改动云端环境。

- 2026-06-25: Added repository guidance, created docs scaffolding, and prepared the project for git initialization.
- 2026-06-25: Initialized git and recorded an initial repository baseline commit.
- 2026-06-25: Drafted the first autonomous-basis design spec for the AI Studio demo.
- 2026-06-25: Wrote the first implementation plan for the autonomous basis layer.
- 2026-06-25: Defined the first independent deployment v1 design for a single-VPS Supabase-backed system.
- 2026-06-26: Began Supabase schema alignment work with resource hierarchy, news pipeline, and contract tests.
- 2026-06-26: Added shared LLM provider registry, KNOWS-backed news refresh flow, Three.js globe renderer, and overlay stack cleanup.
- 2026-06-26: Continued UI tone-down pass for the demo shell, chat overlay, and AI Elements sandbox; aligned the visual language toward slate/zinc and preserved provider and export behavior.
- 2026-06-26: Verified `npm run lint`, `node tests/news-pipeline.test.mjs`, `node tests/news-knows-adapter.test.mjs`, and `npm run build`.
- 2026-06-28: Designed and built the personalized OSINTel branch. Ported the lifescience-research-copilot retrieval loop to TypeScript (Europe PMC + ClinicalTrials.gov adapters, citation registry, zero-hallucination verifier with selftest), added `/api/personal/{literature,trials,feed,review,assistant}` routes reusing the multi-provider LLM proxy and news pipeline, and shipped a gated "My" tab (MyPersonalView) with five sections: personalized news windows, 90-day articles, PubMed papers, recruiting trials, and a grounded AI assistant with a zero-hallucination review generator.
- 2026-06-28: Verified `npm run lint`, `node tests/research-pipeline.test.mjs`, and `npm run build`; smoke-tested all five `/api/personal/*` routes live (real PubMed/CT.gov data, extractive review fallback verified, news windows, assistant fallback).
- 2026-06-28: Added three modules on the personalized branch. (1) Shared KnowS evidence search client (`src/lib/knows/*`, 6 sources, serial multi-search, anonymous fallback on 401/403) with `/api/knows/search` and `/api/knows/multi`; rebased the news adapter onto it (fixed the `results` vs `evidences` mismatch so the feed uses real KnowS data) and added a KnowS evidence panel plus assistant grounding in the My hub. (2) Global floating AI chatbot (`FloatingChatbot.tsx`) with provider/model selection incl. custom, credential config, system context, multi-session history persisted to localStorage, and collapsible reasoning; added a server-side `.env` LLM fallback to `/api/osint/chat-custom`. (3) Local username/password auth + registration (`/api/auth/login`, `/api/auth/register`) with `.env` `DEFAULT_USERNAME`/`DEFAULT_PASSWORD` and an in-app form; sessions persist and restore via localStorage.
- 2026-06-28: Added server-side OpenAI-compatible LLM config (`LLM_API_KEY`/`LLM_BASE_URL`/`LLM_MODEL`, StepFun) used by the personalized translate/review/assistant routes and the floating chatbot; added an LLM Chinese-translation route and a translate toggle in the My hub.
- 2026-06-28: Verified `npm run lint`, the research/knows/news/schema tests, and `npm run build`; smoke-tested KnowS, translate, review, assistant, and auth routes live.
- 2026-07-02: Began issue #10 production-hardening pass. Added `docs/process/mock-audit.md`, runtime mode helpers, and `tests/mock-audit.test.mjs`; changed `/api/osint/fetch` to use the real search/news pipeline without synthetic insertion, changed `/api/osint/daily-summary` to use extractive fallback instead of fixed simulated clinical claims, added `/healthz`, `/readyz`, and `/api/ops/status`, marked legacy watchdog as `demo_only`, made rollback explicitly `unavailable`, and stopped chat surfaces from fabricating medical answers when no real LLM is configured.
- 2026-12-25: Began Plan 007 P0 implementation. Added truthful readiness, JSON 404 for unknown API routes, production-mode startup, source-only server news refresh, distinct stale/demo/unavailable states, and UI labeling for bundled demo feed data.
- 2026-12-25: Tightened citation badge semantics, removed automatic Firestore patient-profile sync, added explicit minimal-field research consent, denied patient-profile access in source Firestore rules, and gated local username/password auth to explicitly enabled development builds.
- 2026-12-25: Upgraded Vite to 6.4.6 and Firebase to 13.5.1; applied semver-compatible audit fixes without `--force`. Production-tree audit now reports zero critical/high and two moderate findings.
- 2026-12-25: `npm run lint` and `npm run build` pass. Build still reports the existing large main-chunk advisory. No test suite, browser smoke, deployment, Firestore rules publish, or remote profile deletion was performed.
- 2026-12-26: Fetched `origin/main`; remote HEAD still matches local base `877773e` with no new upstream commits. The working tree was left unchanged by fetch. EdgeOne/Firebase deployment remains blocked because the checkout has no platform CLI/config or deploy workflow.
- 2026-12-26: Inspected EdgeOne production project settings. `osintel-pancrepal` is connected to `PancrePal-xiaoyibao/osintel-pancrepal:main` with automatic production deployment enabled (`npm install`, `npm run build`, Vite output `dist`, Node 22.11.0). Read-only GETs to `/api/health` and `/api/osint/feed/cached` on `osintel.xiaoyibao.com.cn` return HTTP 200 `text/html` with the SPA shell, confirming this deployment does not currently serve the Express API. No setting, environment variable, or deployment was changed.
- 2026-12-26: Pre-push checks passed: npm install dry-run, `npm run lint`, `npm run build`, and all 178 tests across 19 files on Node 22.19.0. Pipeline performance baseline passed (1,000-item scoring 3.5 ms; filtering and pagination 3.5 ms). The dry-run warned that some Firebase transitive packages declare Node >=24.12, but exited 0; the Node 22 build passed. The Node E2E test required full access because sandboxed local listener creation returns EPERM; it passed in the authorized full-access run. No deployment, Firebase rules publish, or remote-data deletion occurred.
- 2026-12-26: Started the built production entry point locally. `/api/health` returned JSON 200 and an unknown `/api/*` route returned JSON 404. The local process was stopped after its startup refresh ran; no production deployment was involved.
- 2026-12-26: Pushed commit `98e8624` to `origin/main`; `git ls-remote` confirmed remote HEAD equality. EdgeOne deployment `dp5pu4950n5v` completed successfully from `main`. Post-deploy GET checks to `/`, `/api/health`, `/api/osint/feed/cached`, and `/api/unknown-route` show the static SPA is live, but all three API paths return HTTP 200 `text/html`; the API runtime mapping remains unresolved.
- 2026-12-26: Confirmed osintel-9261e Web app registration via Firebase CLI. Auth project lookup returned CONFIGURATION_NOT_FOUND. No provider, user, rules or production changes.
- 2026-12-26: Enabled email/password and authorized OSIntel web domains. Google provider setup needs an authorized console session. Firestore API enable returned 403. Local rules are unpublished.
- 2026-12-26: Judy console confirms both sign-in providers enabled and no database created. Two Tencent host checks reached EdgeOne but failed to reach the Google identity and database endpoints. Local connectivity succeeded.
- 2026-12-26: Created Standard (default) in asia-southeast1 under Spark, confirmed database location and published firestore.rules. Regional login lint and build pass. No live end-user sign-in tested.

- 2026-12-26 · 首页展示服务端 refreshedAt，外观偏好 osintel.theme 默认跟随系统。临床页在本机按来源、国家地区、靶点主题和状态交叉筛选，按展示日期倒序。EgoLite 本地演示模式验证四项组合 7 条，重置 9,918 条。完整数据仍按千条分页拉取后筛选。此次仅本地修改。

- 2026-12-26 · 首页清理摘要、时间与日志，资源雷达改为深色独立画布与参数栏。完成跨癌种说明、中心清洗、表单选中语义和指南术语修正。EgoLite 桌面四卡同尺寸 180×86，移动模拟 390px 正文与工具相隔 7px。


### 2026-12-26 · 交互配色

登录、导航、筛选、表单、聊天、资源雷达等采用共享交互样式。Ego 实测登录、首页和临床试验，已退出演示并恢复跟随系统。 参见[配色规范](../design/interaction-colors.md)。

- 2026-12-26 · Ego 实测首页地球首屏加载及重新展开后连续帧均有变化，类型检查与构建通过。

### 2026-12-26 · 公开内容翻译与药物证据

药物页 6 类 20 项，核对登记、论文和监管来源，移除随机刷新。Ego 验证 GF276、B7-H3、CLDN18.2 和切换语言后保留查询。实测本机翻译到语言包确认，未下载。类型检查、构建、9 项测试通过。 参见[设计与核验记录](../design/languages-and-therapy-evidence.md)。

### 2026-12-26 · 热点新药与临床登记联动及 12 小时增量同步

完成 `src/lib/therapyTrialMatcher.ts`、`src/lib/clinicalTrialsStore.ts`、`HotspotDrugsView` 与 `ClinicalTrialsView` 的缓存共享和跨页预筛选跳转；新增自包含增量同步脚本 `scripts/sync-trials-incremental.mjs` 与 `.github/workflows/trials-incremental-sync.yml`。`npm run lint`、`npm run build` 及 15 项测试（含 9,918 行实测匹配与离线 dry-run/写盘验证）全部通过。

### 2026-12-26 · 中心临床试验数据库与 TCB 多渠道直写

保存设计文档 `docs/design/central-trials-database.md` 与视图迁移 `migrations/20261226070000_central_trials_views.sql`；内化 4 渠道适配器（`scripts/trials-adapters/`）和中心库直写模块（`scripts/trials-db-writer.mjs`）；完成云函数 `cloudfunctions/trials-sync/`、`cloudbaserc.json` 与打包脚本 `npm run build:tcb:trials-sync`（产物 `37.4kb`）。`npm run lint`、`npm run build` 与 20 项单元测试全部通过。

### 2026-12-26 · 中心库迁移落地与 PDAC 新闻时效质量排序

- 通过 `tcb db execute` 在上海 CloudBase 环境 `adequate-crane-d9g1u83s670d801d0` 顺序执行 `20261226050000_trial_card_contract.sql` 与 `20261226070000_central_trials_views.sql`。只读核验：`osintel_schema_migrations` 3 条记录齐备，`public.v1_public_trials` 9,918 条（含中国中心 3,289 条）、`osintel_trial_registry_links` 123 条、`public.v1_public_trial_sources` 4 渠道视图就绪。
- 新增 `src/lib/news/qualityRanking.ts` 并接入 `server.ts`（`/api/osint/feed/cached`）与 `src/components/OSINTFeedView.tsx`：默认过滤超过 18 个月的新闻/指南、超过 3 年的文献/试验以及纯动物/细胞体外实验，取消写死的 7.0 分，改为时效衰减 × 循证权威度 × 患者临床相关性动态计分，并提供「显示历史与基础实验」手动开关。
- `npm run lint`、`npm run build` 及 22 项单元测试（含 `tests/news-quality-ranking.test.mjs`）全部通过。

## 2026-12-27
Actions 51996530353 试跑预计新增 140、更新 593。CDE 零行、ChiCTR 405，已加入空页回归测试。

- 51996878747 首次写库后共 10,058 条、733 条历史，国内两渠道保留旧游标。修复 .gitignore 导致新快照未提交的问题。

## 2026-12-27 · 验收
Actions 51997126097 重跑后中心库 10058 条，历史仍为 733 条，快照 5ef0557。Ego 验证演示首页近 30 天 7 条、近 1 天 0 条、中文展开与 EN 隐藏。类型及生产构建通过。

- 2026-12-27 智谱接口真实返回 200、glm-4.7-flash，短句 40 tokens。全量测试 207 项通过。免费接口实测会返回 429。

- 新提示词生成 7 条演示预译，校对后按输入与提示词版本保留，重复执行不改动译文。

- 新闻工作流 52004071351 成功，2 条新闻。试验 52004287532 完成 8 条唯一标题，覆盖 15 条登记。上海 translate-trial 函数 CLI 返回 NCT00001254 的真实译文，匿名客户端被拒。

- 生产站缺 Web 配置，增加静态公开快照回退。新闻 52004723234 两个来源 changed 均为 0。

- 2026-12-27 · 资源雷达三向联动与指南月度同步（`3d3a1ff`）：修复资源雷达医院列表、筛选组合与 3D 地球仪聚焦/高亮的三向联动；诊疗共识扩展至 7 套中英双语指南（含 NCCN V4.2026），并接入 GitHub Actions 每月自动核验与快照同步（`.github/workflows/guidelines-monthly-sync.yml`）。

- 2026-12-27 · 全球高通量胰腺肿瘤中心扩展与线上验收（`d3343be`）：补录大连中山医院（李晌）、山西太原白求恩医院（郭亚荣）、苏一附院肿瘤内科并完善鼓楼/省人医分类；中国 6 大高通量中心加注 `👑` 徽章与置顶排序；扩展美、德、日、韩、荷、意、法、英 8 国共 27 家旗舰中心（全库 87 家）；`npm run lint`、11 项单测与 `npm run build` 全通过，且经 EgoLite 实测 `https://osintel.xiaoyibao.com.cn` 已自动部署生效（9 国按钮、87 家计数、6 大高通量中心 `👑` 置顶及 3D 地球仪联动均已核实）。

## 2026-12-28 国内邮箱入口
生产站 ?account=cn 显示暂未开放。已在本地拆分登录与注册入口，校验中英文表单、缺配置和地区隔离。类型检查、3 项表单及隐私测试、生产构建通过。尚未实测验证码与真实会话。

- 2026-12-28 24473ae 已上线并看到注册表单。生产登录预检 403，CreateAuthDomain 返回当前套餐无法执行此操作。ModifyLoginConfig 返回请求 ID，但 EmailLogin 持续为 false。未验证真实邮箱。

- 2026-12-28 国内邮箱模块更新。邮箱密码、验证码登录与注册已接入。npm run lint、npm run build 及邮箱与聊天隐私测试共 6 项通过。Ego 浏览器本地确认三种表单切换及一键进入演示控制台。验证回调使用模拟 SDK，未实际发信、登录或验证刷新与退出。

- 2026-12-28 CloudBase HTTP 测试。CloudBase 控制台跨域设置显示 11 条默认域名，添加时要求升级，已取消。tcb env usage 本期 2.05/3000，按量扣减 0。tccli 查询登录配置权限不足。Makers 1.0.2 构建后用 Node 触发 fetch，三个空请求均得到 400 INVALID_ARGUMENT。

- 2026-12-28 EdgeOne 国内站验证。用户提供的 Makers 项目直链和 CLI 均已确认匹配。30 天工作空间用量为边缘函数 2809/300 万次、CPU 约 1.57 万/300 万 ms、构建 51.37/300 分钟。官方 makers dev 运行隔离函数，GET 404，测试 POST 200，三个 CloudBase 请求均返回 400 INVALID_ARGUMENT。尚未验证真实用户或云端执行。

- 2026-12-28 同源认证。EdgeOne 邮箱接入本地验收通过。npm run lint、关闭直连密钥的 Edge 模式 npm run build、node --import tsx --test tests/edge-email.test.mjs tests/email-auth.test.mjs tests/cloud-chat-privacy.test.mjs 共 9 项通过。Makers dev 实测 session 200、外站 403、logout 200、非法动作 400。ego-browser 在本地构建确认首次空会话 200、验证码和注册切换、演示登录。有效账号和验证码使用模拟响应，尚无云端验收。

- 2026-12-29 快进合并到 37d2bde 后，通过类型检查、11 项认证与隐私及种子数据测试和 Edge 模式生产构建。生产开关和站点来源已写入，真实邮箱尚未验收。
