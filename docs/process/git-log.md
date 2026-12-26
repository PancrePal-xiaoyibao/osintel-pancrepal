# Git Log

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
