- 2026-12-26: Trial snapshot publication rights are confirmed by the user, who states they developed the private upstream project and own the snapshot. Third-party datasets outside this snapshot still require source-specific review. An earlier public OSINT commit already contains it; no history rewrite was requested.
- 2026-12-26: Trial data design retains `osintel_trial_entries` as the source-specific record, adds typed card/filter fields and proposes a separate cross-registry link table. `date_type`, `display_date`, and first-public/registered date stay distinct. Source hash decides no-op vs history+upsert; only successful DB commit advances each source cursor; publish a versioned read model only after license and validation gates.
- 2026-12-26: Two-pass UI/table audit found trial DB/UI disconnect, resource map in-memory seed, file-backed news/cache, mock reports/watchdog and non-persisting manual submissions. Keep user profiles, LLM settings/keys and research query histories browser-only/ephemeral. Add resource center persistence; defer submissions/report tables until real workflow exists.
# Decision Log

- 2026-12-26: CloudBase environment `adequate-crane-d9g1u83s670d801d0` is the domestic PostgreSQL and Auth primary; email/password is enabled. Created an OSIntel-only 11-table schema with 16 RLS policies and imported the 2026-12-21 six-cancer snapshot (9,918 disease rows). The canonical Unified MCP database was not found in its configured work path, so this import is documented as a seed snapshot, not a complete MCP copy. Cloud chat text sync is separately opt-in; profile fields and LLM/API credentials are excluded. No chat consent or data was recorded during setup.

- 2026-12-26: CloudBase environment `adequate-crane-d9g1u83s670d801d0` is the current domestic backend candidate; retain EdgeOne frontend and Firebase overseas Auth. Firebase backup/replication scope is limited to permitted public trial/news datasets plus version metadata, never personal profiles, chat, matching criteria or LLM credentials. Current Experience plan is time-limited; confirm free coverage before enabling DB/API workloads.
- 2026-12-26: Do not enable CloudBase anonymous login by default. The supplied Publishable Key initializes the browser SDK and is not a user session. Public data browsing stays guest-accessible without login; persistent accounts use an explicitly configured provider. CloudBase email/password, Google and GitHub were disabled in console at verification time. OAuth requires provider credentials and callbacks.
- 2026-12-26: CloudBase architecture is API capable in principle, but the console only verifies available product pages, not provisioned PostgreSQL/document DB, API capacity or zero-cost operation. Keep EdgeOne static frontend, make CloudBase the domestic backend candidate, and use Firebase only as an overseas service and optional public-data replica; no second authoritative data store.

- 2026-12-26: Evaluate CloudBase as the primary domestic backend for authentication, database and API while keeping EdgeOne frontend. Firebase remains an overseas authentication and potential backup option; cross-border data transfer requires dataset-specific review. New target environment `adequate-crane-d9g1u83s670d801d0` replaces the earlier xyb environment; no automatic identity merge.

- 2026-12-26: The current P0 checklist in Plan 007 is the authoritative status for the privacy, runtime and independent clinical/news ingestion work; earlier status paragraphs are historical where inconsistent.

- 2026-12-26: User elevated Unified Trials MCP initialization, independent collectors and daily incremental updates to P0.

- 2026-12-26: Unified Trials MCP 的数据和采集、增量逻辑是 OSIntel 临床能力的核心输入。通过一次性导入及必要代码迁入实现独立运行，保留许可和来源，不把 MCP 简化为字段参考。

- 2026-12-26: 用户的患者画像、匹配条件和 LLM 配置（含用户 API Key）仅在浏览器持久化，不写入应用云数据库或备份。调用过程中请求和必要配置可能经过 API 并发往模型提供商，必须清楚告知；个人字段传输须单独授权并最小化。聊天欢迎消息中的画像字段已移除；云端保存聊天正文需单独勾选同意，且不含画像结构或 LLM 配置/API Key。实际用户同意后的写入和撤回仍待验证。

- 2026-12-26: User clarified Firebase serves overseas user access and authentication and may support a regional database or backup when data residency requirements apply. This does not request storage of personal matching criteria. Determine each dataset's residency and permitted transfer before selecting storage or replication. Backup scope and schedule remain open.

- 2026-12-26: 小胰宝知识小程序数据库现有 SQL 是 MySQL/TDSQL-C，纠正此前仅从 CloudBase 通用文档讨论 PostgreSQL 的推测。是否共享实例、隔离方式及成本需核实后决定；现有数据库表及认证数据不得直接复用为 OSIntel 表。

- 2026-12-26: 国内账号拟复用「小胰宝知识小程序」CloudBase 环境 `xyb-xxj-d2g1yywyo09431ad8`（上海）。认证用户池及公共配置需要验证。海外使用 Firebase；两者不自动合并账号。公开临床数据先采用单一静态快照，保留来源及刷新状态，避免同时维护多个权威数据源。

- 2026-06-25: Keep the product centered on a Three.js globe interface, `ai-elements`-style assistant components, and Supabase-aligned schema design.
- 2026-06-28: Build the personalized OSINTel as a separate branch and in-app surface (a "My" tab + `/api/personal/*` namespace), leaving the general feed and routes unchanged.
- 2026-06-28: Port the lifescience-research-copilot retrieval and zero-hallucination logic to TypeScript inside the Express server rather than shelling out to the Python `review.py`, to keep the single-Node-process deployment model and reuse existing types and the multi-provider LLM proxy.
- 2026-06-28: Keep the research surface de-identified: only derived gene/cancer tokens are sent to external APIs (Europe PMC, ClinicalTrials.gov); no PatientProfile PII leaves the device.
- 2026-07-02: Adopt an explicit runtime mode contract for production hardening: `real`, `graceful_fallback`, `demo_only`, and `unavailable`. Production-facing APIs must not insert simulated medical content into real feed or chat state when upstream search/model providers are unavailable.
- 2026-12-25: Keep the complete patient profile in browser storage and remove account-driven Firestore profile sync. Personalized endpoints receive no profile by default; a separate opt-in may send only selected mutation labels and optional city, and the server drops all detailed case fields. Local username/password auth is development-only and disabled unless both client and server flags are set.
- 2026-12-25: Keep bundled news seeds in a visibly `demo_only` client state. Server refresh responses use source-backed `real`, stale-cache `graceful_fallback`, or `unavailable`; they never merge seed content into live API data.
- 2026-12-25: Adopt `react-i18next` plus `i18next` for the planned Chinese/English UI catalog migration. Translate public research content only on demand, retain original text and source links, label machine translations, and never send patient-profile fields to translation providers.
- 2026-12-25: Upgrade Vite to 6.4.6 and Firebase to 13.5.1, then apply non-forced semver-compatible audit fixes. Firebase 13 compatibility is checked against the existing modular Auth imports; live sign-in remains to be verified.
- 2026-12-26: Treat EdgeOne GitHub auto deployment and API execution as separate capabilities. The `osintel-pancrepal` production project watches `main` and builds/publishes Vite `dist`; live `/api/*` checks return that SPA HTML, so API work requires an explicit Node origin or request-function runtime and routing before P0-01 can pass.
- 2026-12-26: Select Firebase Web Auth settings as one complete set. Keep the new project development-only pending Auth setup and a production account migration decision.
- 2026-12-26: Use osintel-9261e for Firebase Auth and Firestore. Only the language preference syncs. No patient, query, chat or model credentials enter that document.
- 2026-12-26: Keep Spark and zero additional spend. Plan anonymous access to versioned public trial snapshots on EdgeOne to avoid a Firebase network dependency for browsing.
- 2026-12-26: Use CloudBase for mainland accounts and Firebase for overseas accounts. Separate identities and load only the selected SDK. Shanghai time zone is a first-visit hint with a manual override.

- 2026-12-26 · 首页展示服务端 refreshedAt，外观偏好 osintel.theme 默认跟随系统。临床页在本机按来源、国家地区、靶点主题和状态交叉筛选，按展示日期倒序。EgoLite 本地演示模式验证四项组合 7 条，重置 9,918 条。完整数据仍按千条分页拉取后筛选。此次仅本地修改。

- 2026-12-26 · 监控默认收起，API 健康与演示指标分开。工具组整体定位，桌面吸附两侧，窄屏使用独立底栏，位置只保存在浏览器。靶点筛选以来源标签拆分计数，保留登记原文。


### 2026-12-26 · 交互配色

采用蓝紫主色和双主题选中色。状态与临床标签保留独立语义色。 参见[配色规范](../design/interaction-colors.md)。

- 2026-12-26 · 首页动态地球默认展开，保留手动收起。

### 2026-12-26 · 公开内容翻译与药物证据

界面采用 react-i18next，药物证据人工双语，公开文本按需翻译。Web 无法抵扣小程序赠送额度，混元默认关闭，浏览器本机翻译按需下载。 参见[设计与核验记录](../design/languages-and-therapy-evidence.md)。

### 2026-12-26 · 热点新药与临床登记联动及 12 小时增量同步

抽取共享 CloudBase 快照缓存模块（`src/lib/clinicalTrialsStore.ts`）与纯函数匹配模块（`src/lib/therapyTrialMatcher.ts`），在药物详情中按登记号和药物代码匹配 9,918 条临床记录与实时情报流，组合方案以主研药物为锚点避免单药污染。增量同步脚本 `scripts/sync-trials-incremental.mjs` 直接调用 ClinicalTrials.gov v2 API 并专项保鲜 `therapyEvidence.ts` 中的 NCT 编号，保留基线 CDE/ChiCTR 并显式标记为国内缓存待刷新，通过 `.github/workflows/trials-incremental-sync.yml` 每 12 小时运行。

### 2026-12-26 · 中心临床试验数据库与 TCB 多渠道直写

确立以 CloudBase 上海 PostgreSQL（`adequate-crane-d9g1u83s670d801d0`）作为跨应用共享的中心临床试验数据库，详见 `docs/design/central-trials-database.md`。公共临床层通过 `v1_public_trials` 与 `v1_public_trial_sources` 版本化只读视图对外暴露，应用私有数据严格隔离。内化 `ctgov_v2`、`cde_cn`、`chictr_cn`、`who_ictrp` 四个适配器至 `scripts/trials-adapters/`，并通过 CloudBase 云函数 `cloudfunctions/trials-sync/`（`cloudbaserc.json` 每 12 小时定时触发）直写中心库，替代自托管 Runner。

## 2026-12-27
以 Actions 每日北京时间 09、21 时为准。写库缺少 Service Key 时失败，国内检索首屏为空时保留游标。

## 2026-12-27 · 演示新闻和翻译
首页默认近 30 天，按发布时间降序，同一时间按质量评分排序。演示快照使用检索时间字段和内置中文译文，禁止将抓取时间当作发布时间。EN 不翻译文章，试验保留双向翻译。待审核公开新闻只允许本机翻译。

## 2026-12-27 · GLM 新闻翻译
免费 GLM-4.7-Flash 用于静态预译和 Node 已审核新闻按需翻译。不切换付费模型。医学措辞由提示词约束，数值和登记号另做校验。

## 2026-12-27 · 翻译调度
GitHub Actions 负责新闻与试验标题增量。CloudBase PostgreSQL 保存公开译文，实时查询只接受合法 NCT 登记键，Web 端不持有 GLM 服务密钥。

- 未配置公开 Web 凭证时以仓库公开 JSON 作为只读回退，实时翻译仍需要登录，禁止将写库或模型凭证发布给浏览器。

## 2026-12-28 国内邮箱认证
国内由 CloudBase 处理邮箱密码和注册验证码，海外账号独立。浏览器只使用可公开的匿名访问令牌初始化 SDK。验证码阶段清空表单密码，已有会话以 SDK 返回的非匿名用户为准。

- 2026-12-28 体验版无法添加生产安全域名时保持演示与静态快照可用，避免展示无法提交的凭据表单，不自动升级套餐。

- 2026-12-28 国内邮箱模块更新。国内邮箱验证码登录使用 signInWithOtp 并设置 shouldCreateUser=false，注册单独使用 signUp。仅接受 getSession 返回的非匿名用户。一键模拟登录继续独立进入演示。保留 EdgeOne 域名就绪开关。

- 2026-12-28 CloudBase HTTP 测试。维持零预算，暂不升级 CloudBase，不改 DNS 或生产认证入口。隔离测试只验证服务端 HTTP 接口连通性。

- 2026-12-28 EdgeOne 国内站验证。国内站工作空间确认为 default-pages-zone 免费版。保持 main 自动发布、预览自动发布关闭，诊断函数只在隔离目录中运行，未开通额外服务。

- 2026-12-28 同源认证。EdgeOne 邮箱模式仅负责身份认证，同源 POST /api/auth 使用 CloudBase HTTP API。仅在 Secure、HttpOnly、SameSite=Strict 会话 Cookie 存放访问令牌，不保存刷新令牌。过期后重新登录。此模式使用公共快照，禁用依赖直连用户会话的聊天同步及试验实时翻译。

- 2026-12-29 按用户指令通过 main 自动发布同源邮箱认证，仅在 EdgeOne 生产环境启用，保留一键演示。未调整预览分支设置或套餐。
