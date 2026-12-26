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
