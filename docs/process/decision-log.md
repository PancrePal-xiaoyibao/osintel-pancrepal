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
