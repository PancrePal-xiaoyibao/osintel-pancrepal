# Handoff

- 2026-12-26 current state: CloudBase environment `adequate-crane-d9g1u83s670d801d0` has email/password auth enabled and the OSIntel PostgreSQL schema installed (11 tables, 16 RLS policies). The 2026-12-21 xyb-trials-site snapshot is imported and public SDK pagination returned all 9,918 rows with expected disease counts. This does not establish that Unified Trials MCP's configured canonical database was imported; its expected local `work/trials.db` was absent. Chat-body sync is behind a separate in-chat consent checkbox, with profile/config/key fields excluded. No consent was accepted or personal chat row created during setup. package usage shows 0.09/3,000 resource points. `npm run lint`, `npm run test:cloudbase-seed` (2/2), `npm run test:cloud-chat-privacy` (2/2), and `npm run build` pass. Next verify current free-plan usage, actual user sign-in and consent write/withdraw only after an explicit user choice; a public trial read UI is now implemented. Inspect P0-01 API routing and migrate/own source collectors. No production API deployment or scheduled refresh exists yet.

- 2026-12-26: Updated CloudBase console verification supersedes the prior mismatch note: environment `adequate-crane-d9g1u83s670d801d0` in `ap-shanghai` is visible under the current account. Experience plan shows 3,000 resource points (0 used) and expiry 2027-06-26. Email/password, Google and GitHub auth are disabled. PostgreSQL management and document DB menus are visible, but provisioning, capacity, permissions and cost are unverified. HTTP gateway lists invocation and outbound-traffic charges. Static hosting has no deployed app. User-provided application admin credentials are sensitive and must not be stored in the repo or logs; they are not proof of a CloudBase Auth account.

- Architecture target: CloudBase is the domestic backend candidate, EdgeOne remains frontend, Firebase is overseas Auth and an optional backup/replica for permitted public trial/news data only. No personal profiles, chat, search criteria or LLM credentials may be copied to Firebase. Auth identities are independent. The publishable key initializes the web SDK and is not an anonymous user login. Public browsing should not require anonymous login. No Firebase backup or CloudBase DB/API workload has been created.

- P0-07b schema and seed import milestones are complete; P0-07b overall still needs authenticated-write and cost validation. Canonical MCP baseline reconciliation and adapter migration remain open. P0-08 independent daily increments, manual/12-hour jobs, and validated publication remain TODO.

- Unified Trials MCP 是临床采集核心来源。已核对 `xyb-trials-site` 的六份 `built_v2.json` 共 9,918 病种记录，游标标记 2026-12-21；这不是对完整 MCP 原始数据库的证明。需核对完整基线并复制数据，把 MCP 必要来源适配器、同步状态和更新逻辑迁入本仓库，保证日增量／每 12 小时及手工运行不依赖外部项目或 Mac。尚未导入、迁移代码或上线任务。

- 隐私一致性审查：画像和用户 LLM 配置保存在浏览器；调用时当前代码会向 `/api` 传输用户 API Key。`OSINTChatView` 的欢迎消息包含突变、城市和治疗方案，且随后被纳入发往 API 的聊天历史，违反既定最小字段授权目标，修复前不得宣称所有聊天路径都不传输治疗方案。完整架构及当前状态见 `docs/design/system-architecture.md`。

- 2026-12-26: User clarified Firebase is for overseas access and authentication, with regional database placement or backup subject to data residency requirements. It is not a request to store personal matching criteria. Current Firestore rules deny `patient_profiles`; local profile handling remains unchanged. Determine backup scope and permitted cross-border flows before implementation.

- 国内登录选用现有 CloudBase 项目「小胰宝知识小程序」，环境 ID `xyb-xxj-d2g1yywyo09431ad8`，区域 `ap-shanghai`。配置来源为 `/Volumes/dev/projects/小胰宝知识小程序/.env.local`。该选择已记录，尚未在 OSIntel 配置或验证登录、用户池、域名和额度。只可使用经核实的 Web 公共配置，严禁复制管理密钥或数据库连接串到前端。
- 数据库纠正：该项目的 SQL 迁移及数据库文档指向 CloudBase CynosDB / TDSQL-C MySQL 8.0，而非已确认的 PostgreSQL。项目文档记录过 `modifyDataModel create` 覆盖现有表的事故，严禁在已有表上尝试此操作。真实实例容量、套餐、权限和连通性尚未核实，OSIntel 尚未接入或导入。参考项目的迁移脚本会执行 DDL，且 TLS 配置关闭证书校验，不得直接用于生产部署。
- 架构评估（2026-12-26）：EdgeOne 静态前端、国内 CloudBase 登录、海外 Firebase 登录及新加坡 Firestore 是当前目标。两套账号独立，患者画像保留本地。公共试验数据建议使用一份带版本和来源的静态快照，增量同步由本仓库维护；静态快照与 Firestore 镜像不要同时作为权威数据源。现有 Express API 在线仍不可用，云端登录、试验数据导入和定时增量均未验收。先完成国内认证与公开数据闭环，再决定需要哪些服务端 API，暂不新增服务器或引入第二套临床数据库。

- Older xyb CloudBase entries above are historical and superseded by environment `adequate-crane-d9g1u83s670d801d0`. Current CloudBase auth, cost and database findings are captured in `docs/design/system-architecture.md` and Plan 007.

- Review `AGENTS.md` before making changes.
- Update the decision and progress logs when product direction or implementation constraints change.
- Keep the `KNOWS_API_KEY` and `KNOWS_BASE_URL` entries in `.env.example` aligned with the news pipeline whenever the evidence endpoint changes.
- The current UI direction is intentionally calmer: slate/zinc surfaces, reduced neon emphasis, and preserved AI chat/history/export behavior.
- Issue #10 introduced an explicit runtime mode contract. Treat `real` as production data/model output, `graceful_fallback` as deterministic extraction/cached data, `demo_only` as excluded from production readiness, and `unavailable` as no safe output. Do not reintroduce synthetic medical answers or random NCT/news records into production feed/chat state.
- Plan 007 P0 code is pushed in commit `98e8624`; EdgeOne auto deployment succeeded. Project `osintel-pancrepal` deploys `main` as static Vite `dist`, and live `/api/*` still returns SPA HTML. Before P0-01 can pass, select and configure a Node API origin or compatible request-function runtime and route API paths to it.
- Patient profiles no longer sync through the app. The current `firestore.rules` denies the `patient_profiles` collection and was published to `osintel-9261e`; legacy remote profile documents in any prior project were not inspected or deleted.
- P0-04: the My view's research consent sends selected mutation labels plus optional city. This does not cover every chat path: `OSINTChatView` currently puts profile-derived treatment, mutation and city in chat history sent to the API. Repair and verify all paths before claiming this boundary is satisfied.
- Local username/password auth requires `LOCAL_AUTH_ENABLED=true`, `VITE_ENABLE_LOCAL_AUTH=true`, and a development runtime. Production startup sets `NODE_ENV=production`; there is no default account fallback.
- Current `npm audit --omit=dev` result: 0 critical, 0 high, 2 moderate. Vite 6.4.6 and Firebase 13.5.1 are locked. Pre-push checks pass on Node 22.19: npm install dry-run, lint, build, all 178 tests, and the local built-server health/JSON-404 smoke. Pipeline performance baseline passes at 3.5 ms for 1,000-item scoring and 3.5 ms for filtering/pagination. The npm dry-run warns that some Firebase transitives declare Node >=24.12; install and build both complete on Node 22.19. Browser sign-in remains unverified; production API routes are confirmed to return SPA HTML and need runtime mapping.
- Plan 007 P1-05/06 contain the approved i18n/content-translation design. See the December 26 migration update below.
- EdgeOne GitHub auto deployment is enabled for `main`; the push succeeded and the static build completed. No Firebase rules publish or manual deployment was performed. The EdgeOne production environment still lists `DEFAULT_USERNAME` and `DEFAULT_PASSWORD` variable names; values are masked and must never be copied into records. Do not publish Firebase rules or change production settings without authorization.
- 2026-12-26: Local .env.development.local selects osintel-9261e for Vite development only. Confirm Authentication initialization, providers and authorized domains before switching production. Keep Admin credentials outside client builds.
- 2026-12-26: Set VITE_FIREBASE_API_KEY for the specified Web app in EdgeOne before release. The Singapore Firestore database and reviewed rules exist; verify Google and email sessions, preference isolation and logout. No Blaze upgrade. Public trial snapshots and guest browsing are planned only.
- 2026-12-26: Supersedes pending Firestore steps. Singapore database and owner-only language rules are live. Select the CloudBase tenant before configuring its Web publishable key, domains and providers. Configure both sets of Web variables on EdgeOne. No admin credentials in Vite. Domestic language stays local.


- 2026-12-26: Latest frontend/table scan is documented in `docs/design/frontend-data-contract-2026-12-26.md`. CloudBase has 11 deployed tables; the trial UI reads `osintel_trial_entries` via the public CloudBase SDK. Registry-links and resource-centers are present in a drafted forward migration but not yet applied; manual submissions remain conditional. Typed card fields and two-round mapping are documented.
- 2026-12-26: The user confirmed they developed the private upstream project and own the imported snapshot rights. A previous public OSINT commit already contains the files; no additional public data publish or history rewrite was done.
- 2026-12-26: Unified MCP `ctv.db` studies=1,434; ChiCTR pancreatic archive=468; a separate MCP ChiCTR file=1 placeholder. No configured canonical `trialDatabase` path was found, so full-baseline reconciliation is still open. Next: obtain rights determination, enumerate official source archives/read-only schemas and coverage, then wire a validated CloudBase trial read path and implement OSIntel-owned adapters/sync.
- 2026-12-26: Added a public read-only CloudBase `ClinicalTrialsView` with six-disease filters, keyword/protocol/sponsor/site search, detail fields, bounded pagination and payload compatibility. Added a forward migration for typed trial card columns, normalized cross-registry links, and verified resource centers. Migration is not applied because local `tcb` CLI has no authenticated identity. Resource map now prefers verified DB rows and falls back to its existing data until a vetted center dataset is loaded.

- 2026-12-26 · 首页展示服务端 refreshedAt，外观偏好 osintel.theme 默认跟随系统。临床页在本机按来源、国家地区、靶点主题和状态交叉筛选，按展示日期倒序。EgoLite 本地演示模式验证四项组合 7 条，重置 9,918 条。完整数据仍按千条分页拉取后筛选。此次仅本地修改。

- 2026-12-26 · 本地 3000 端口可预览。实测沉浸式翻译扩展在桌面右侧截获部分点击，默认停靠左侧。未操作扩展。临床 9,918 行首卡中心摘要为河南省肿瘤医院，登记快照日期独立显示。


### 2026-12-26 · 交互配色

新增按钮复用 src/index.css 的 action 系列类，用 aria-current 或 aria-pressed 表达选择。后续可补测其余页面。 参见[配色规范](../design/interaction-colors.md)。

- 2026-12-26 · 首页地球沿用 WarRoomGlobe，收起时卸载画布，重新展开后恢复动画。

### 2026-12-26 · 公开内容翻译与药物证据

Plan 007 P1-05/06 部分实现。旧页面仍需逐步迁移。未启用 CloudBase 付费服务，未实测混元生成。药物页为人工核对数据，非自动更新。 参见[设计与核验记录](../design/languages-and-therapy-evidence.md)。

### 2026-12-26 · 热点新药与临床登记联动及 12 小时增量同步

尚未对 ClinicalTrials.gov 外网执行实时拉取（当前沙箱无外网，已在离线 fixture 下完成 dry-run 与原子写盘测试），也未推送到 GitHub 触发 Actions。CDE 与 ChiCTR 国内源在 GitHub 托管 Runner 上保持基线缓存并标记 `stale_domestic_cached`，后续如需全自动国内刷新需补齐国内节点或合规适配器。delta CSV 写入云端 CloudBase 表仍需配置凭证后的导入步骤。

### 2026-12-26 · 中心临床试验数据库与 TCB 多渠道直写

`migrations/20261226070000_central_trials_views.sql` 与 `cloudfunctions/trials-sync` 已在本地完成打包与 20 项单测，尚未推送到线上 CloudBase 环境 `adequate-crane-d9g1u83s670d801d0`。下一步上线顺序：先在 CloudBase 执行 `20261226070000_central_trials_views.sql` 建立只读视图与渠道种子，再用 `tcb fn deploy trials-sync -e adequate-crane-d9g1u83s670d801d0` 部署云函数并注入写库环境变量，先以 `{"dryRun":true}` 实测上海节点对 ClinicalTrials.gov / CDE / ChiCTR 的真实连通性与耗时，确认后再放开正式写库。

### 2026-12-26 · 中心库已落库与云函数部署阻塞点

中心库迁移（`050000` + `070000`）已实际落库并验证通过。已在 CloudBase 控制台创建并上传部署 `trials-sync`（`fn-0b9a5258ef347848`，Node.js 24.11，v2 云函数底座），但实测确认两个平台限制：
1. 新版 CloudBase v2 云函数控制台明确标注「定时触发器：云开发云函数暂不支持」，无法在 TCB 内部直接配置 12 小时 cron 触发器，且旧版 CLI 3.7.0 的 `tcb fn detail/invoke/code update` 暂不兼容该 v2 底座。
2. 控制台模板默认 3 秒执行超时，首次 `dryRun` 测试命中 `FUNCTIONS_TIME_LIMIT_EXCEEDED (3000ms)`。
建议改用 **GitHub Actions 每 12 小时定时调度（`.github/workflows/trials-incremental-sync.yml`）+ `--write-db` 直写上海 CloudBase 中心库**（零费用、20 分钟超时、天然支持 cron 与手动触发），TCB 云函数仅保留为按需轻量 API。

## 2026-12-27
服务密钥只保留在 Actions Secrets。核验写库以 sync_runs 和来源游标为准，部分成功须分渠道检查。

## 2026-12-27 · 翻译边界
上海体验版点击 hy-mt2-lite 显示升级套餐，已取消。体验对话禁用，无真实模型输出。保持 VITE_CLOUDBASE_TRANSLATION 为空。本机 Translator 返回 downloadable，需用户单独确认下载。演示数据来自 2026-12-26 搜索缓存，非自动更新，过期后可查看历史。

- 2026-12-27 更新演示译文运行 npm run translate:demo，复核后提交 demoZh.json。动态服务需单独配置服务端 GLM_API_KEY。详见 docs/design/languages-and-therapy-evidence.md。

- P0/P1 翻译运维见 docs/design/languages-and-therapy-evidence.md。关注 429、每日队列进度和新闻源状态。应用登录后的客户端调用仍须单独验证。

- EdgeOne 静态站构建从 Git 最近公开试验快照输出 trials.json，新闻与标题由 publish-translations.yml 在北京时间 10:15、22:15 发布至 public/snapshots。无 CloudBase Web 配置时使用这些静态数据。

- 2026-12-27 · 资源雷达与指南现状：线上生产站 `https://osintel.xiaoyibao.com.cn` 已同步至 `d3343be`，资源雷达覆盖 9 国 87 家中心（中国 56、美国 7、日本 5、德国 4、韩国 3、荷兰 3、意大利 3、法国 3、英国 3），支持中国 6 大高通量中心及海外旗舰中心 `👑` 置顶与 3D 地球仪联动；诊疗共识支持 7 套中英双语指南及每月自动核验。若后续需要补充瑞士（苏黎世/伯尔尼大学医院）或调整高通量标记，可直接维护 `src/seed-data.ts` 与 `src/lib/resourceMapUtils.ts`。

## 2026-12-28 国内邮箱上线
EdgeOne 生产构建需检查 VITE_CLOUDBASE_ENV_ID、VITE_CLOUDBASE_REGION 和 VITE_CLOUDBASE_ACCESS_KEY（仅 Publishable Key）。核对 CloudBase 安全域名 osintel.xiaoyibao.com.cn 后重新构建，验收注册收码、登录、刷新与退出。禁止将服务端密钥加入 VITE_ 变量。

EdgeOne 生产环境单值上限 1000 字符。已核对上海环境 ID，公开匿名令牌分为 CLOUDBASE_PUBLISHABLE_KEY_1 和 CLOUDBASE_PUBLISHABLE_KEY_2 两段，仅生产环境生效。轮换时同步更新两段并重新构建。

- 2026-12-28 EdgeOne 分段令牌仅在 CLOUDBASE_WEB_READY=true 时注入。先确认 EmailLogin 回读为 true 且生产域名预检通过，再设置并重新部署。直配 VITE_CLOUDBASE_ACCESS_KEY 仍独立生效。

- 2026-12-28 国内邮箱模块更新。最新回读覆盖此前的关闭状态。DescribeLoginConfig 的 EmailLogin=true，GetProviders 的 email.On=TRUE。11 条安全域名未包含 osintel.xiaoyibao.com.cn，生产来源对 CloudBase 网关 /auth/v1/signin 和 /auth/v1/verification 的 OPTIONS 均为 403。待添加该精确域名，复验跨域许可后再设置 EdgeOne CLOUDBASE_WEB_READY=true 并重新构建。用获授权测试邮箱核实收码、注册、两种登录、刷新与退出。未改动云配置或发布。

- 2026-12-28 CloudBase HTTP 测试。Makers CLI 未登录，国内控制台显示立即开通，国际站显示登录页。需确认现有项目所在工作区和免费额度再做云端预览。不要部署诊断路由。生产接入仍需会话与用户数据权限、限额及真实邮箱验收。

- 2026-12-28 EdgeOne 国内站验证。国内站已登录，覆盖此前未登录记录。项目 osintel-pancrepal，工作空间 zone-3kzmaedf2zky，项目 ID makers-ecj9ribjvdj6。Git 项目生产概览显示 37d2bde，先同步核对远端再准备预览。预览自动部署已关闭，全环境变量含服务端凭据，不要放开所有分支自动构建。测试目录关联跳过 env 同步。未部署，用户邮箱和会话未实测。

- 2026-12-28 同源认证。预览仅对已审查版本启用 VITE_EDGE_EMAIL_AUTH=true（构建及函数运行时）、VITE_CLOUDBASE_ENV_ID 及 EDGE_AUTH_ORIGIN（实际 HTTPS 来源，无结尾斜线，默认采用请求 origin）。保持 CLOUDBASE_WEB_READY=false，不设置 VITE_CLOUDBASE_ACCESS_KEY。无需服务密钥。禁止将本机环境文件和测试脚本部署为路由。预览自动部署关闭，未推送。用授权邮箱验收收码、注册、密码与验证码登录、刷新、退出。内存限流仅单实例，公开发布前核实全站限额与邮件防滥用策略。回滚需关闭开关并重建。

- 2026-12-29 生产环境已配置 VITE_EDGE_EMAIL_AUTH=true 和 EDGE_AUTH_ORIGIN=https://osintel.xiaoyibao.com.cn。发布后核对 /api/auth 的同源 session、异源拒绝、演示入口和构建提交。用户收码及真实会话单独验收。
