# 前端业务与数据表契约（2026-12-26）

## 范围与依据

本清单把当前 React 页面、`server.ts` API、CloudBase 已部署迁移以及浏览器本地存储逐项映射。CloudBase 当前迁移含 11 张表：`osintel_schema_migrations`、`osintel_trial_entries`、`osintel_trial_history`、`osintel_data_sources`、`osintel_rss_feeds`、`osintel_news_items`、`osintel_sync_runs`、`osintel_user_roles`、`osintel_privacy_consents`、`osintel_chat_conversations`、`osintel_chat_messages`。本文件提出的扩展是设计建议，不表示已改动线上数据库。

## 页面/API 到存储映射：第一轮（业务 -> 表或明确本地边界）

| 前端业务 / API | 当前数据路径 | 对应表 / 处置 | 一致性结论 |
|---|---|---|---|
| 试验搜索与详情卡片 | 新增 `ClinicalTrialsView` 通过 CloudBase 公共只读 SDK 分页读取已导入试验；“我的”个性化试验仍调用 `/api/personal/trials` 实时 CT.gov | `osintel_trial_entries`、`osintel_trial_history`、`osintel_data_sources`；新 forward migration 增加 typed card fields 和 cross-registry links | 快照已接到基础临床浏览；typed migration 尚未应用到远端，当前 UI 从已有 payload 兼容读取 |
| OSINT 新闻/聚合流 | RSS/KnowS 聚合；缓存为文件，初始 feed 另含 `seed-data.ts` | `osintel_rss_feeds`、`osintel_news_items`、`osintel_sync_runs` 可承接持久化；缺写入和查询接线 | 部分匹配；当前线上 `/api/*` 仍需 API runtime |
| 资源地图 | 已优先读取 CloudBase 中 verified 的 `osintel_resource_centers`，无表/无已核实数据时回退现有 API/bundled seed | forward migration 新增 `osintel_resource_centers`，支持来源、核验状态、经纬度、分类和 specialties | 接线已写；迁移未应用且当前没有经来源核验的机构数据，所以仍会回退 |
| 报告页 | 15 天报告是 mock 常量；保存的报告目录写入 `pancreas_saved_reports_history` localStorage | 保留报告目录本地；生成报告真实化后再决定是否新增 `osintel_system_reports` | 当前无真实报告表，不能把 mock 当持久化记录 |
| Watchdog / 运行状态 | in-memory demo 指标；`osintel_sync_runs` 已能承载采集执行状态 | 同步执行以 `osintel_sync_runs` 为准；真实运行指标按需从运行平台产生，不另造模拟表 | 部分匹配；`/repair` 是演示行为，应移除或标注 demo |
| 手工情报提交 | `/api/osint/manual-ingest` 做校验评分并返回，当前不持久化 | 若启用审核闭环，再新增 `osintel_manual_submissions`；未经审核不进入公开 `osintel_news_items` | 缺表，但页面目前没有可靠审核/回查流程，列为后续任务 |
| 登录与角色 | CloudBase Auth 管理认证身份；`osintel_user_roles` 保存 app role | CloudBase Auth + `osintel_user_roles` | 对齐；不得重复建 users/密码表 |
| 聊天正文同步 | 默认本地历史；单独同意后调用 CloudBase sync | `osintel_privacy_consents`、`osintel_chat_conversations`、`osintel_chat_messages` | 表设计与同意边界一致；真实授权写入/撤回仍待用户同意后验证 |
| 患者画像、突变、城市、方案 | localStorage；研究请求另有单独、字段最小化的临床研究授权 | **只在浏览器本地**；不新增画像表、不镜像到 Firebase/CloudBase | 符合既定隐私边界 |
| LLM provider、模型、API Key | localStorage；调用时发送给所选 API 路由/提供商 | **不建应用数据库表**；服务端运营 secret 用平台 secret 管理器 | 符合既定边界 |
| UI 语言和个性化开关 | localStorage | 当前本地存储；未来若增加跨设备偏好，仅允许非敏感语言字段 | 暂无 CloudBase 表需求 |
| 个性化文献/翻译/AI | `/api/personal/*`、`/api/knows/*` 即时请求，不存研究请求/画像 | 公开来源仍入新闻/来源模型；用户查询及返回默认不持久化 | 不应为每条 ephemeral API 增加表 |
| 搜索缓存与导出 | `data/search-cache` 文件及浏览器下载 | 缓存可继续作为短期派生缓存；若转云端则设 TTL/上限，不能与 canonical source 表混用 | 当前无数据库表需求 |

## 建议的完整表目录（第二轮反向核对）

| 表 | 状态 | 唯一职责 | 页面/服务消费者 | 权限与隐私 |
|---|---|---|---|---|
| `osintel_schema_migrations` | 已部署 | 数据库迁移版本 | 部署运维 | service role |
| `osintel_trial_entries` | 已部署，待扩字段 | 每登记源当前试验记录 | 临床搜索/详情、发布构建 | 许可允许的公开数据，匿名只读；采集写入仅 job/service role |
| `osintel_trial_history` | 已部署 | 试验内容变化历史 | 详情版本/审计 | 公开数据；变化由 hash 去重 |
| `osintel_trial_registry_links` | **forward migration 已起草，远端未应用** | CDE/ChiCTR/NCT 等登记的显式关联及关联依据 | 卡片“方案号一致/关联登记” | 公开证据，只保存依据和 source IDs，不凭方案号误合并实体 |
| `osintel_data_sources` | 已部署 | 来源配置、cursor、freshness、最近成功/失败 | 来源状态/调度器 | 匿名只读必要公开状态；写入仅 job/service role |
| `osintel_sync_runs` | 已部署，建议扩充 | 来源级执行触发、计数、状态及错误摘要 | 管理/健康界面 | 不记录凭据、请求正文或个人画像；错误码脱敏 |
| `osintel_rss_feeds` | 已部署 | RSS feed 定义/HTTP validators | 新闻采集 | 管理端写入 |
| `osintel_news_items` | 已部署 | 规范化新闻/情报条目，canonical URL 去重 | OSINT feed、新闻详情、导出 | 仅有公开材料；保留原文 URL、发布时间和来源 |
| `osintel_resource_centers` | **forward migration 已起草，远端未应用** | 地图地点/机构及核验来源 | ResourceMapView | 公开信息；联系方式仅在来源公开且核实后纳入 |
| `osintel_manual_submissions` | **条件新增** | 人工投稿待审核队列 | ManualSubmissionView/审核工具 | 需要角色和状态机；禁止直接匿名写公开数据 |
| `osintel_system_reports` | 暂不新增 | 只在报告从 mock 转成有来源的周期报告后保存 | ReportsView | 不含用户研究/画像；按生成版本公开只读 |
| `osintel_user_roles` | 已部署 | CloudBase Auth UID 的应用角色 | 登录和管理能力 | 本人读取；管理员变更需可信后端 |
| `osintel_privacy_consents` | 已部署 | 聊天云同步同意/撤回版本 | 聊天设置 | owner-only |
| `osintel_chat_conversations` | 已部署 | 获得明确同意后的会话元数据 | 用户聊天历史 | owner-only，要求有效 consent |
| `osintel_chat_messages` | 已部署 | 明确同意后的 role/content | 用户聊天历史 | owner-only；key pattern 脱敏；不带 profile/config |

不建 `patient_profiles`、`llm_configs`、`api_keys`、`search_queries` 或用户匹配条件表。`src/lib/schema-contracts.ts` 的旧概念清单与运行 schema 不一致，且含 `patient_profiles`；需改成以上“已部署/建议新增/本地 only”的清晰契约，不能把候选表误报为已经部署。

## Clinical trial 卡片字段契约

卡片模板 `xyb-trials-site/scripts/template.html` 与 `scripts/build.py` 已确认的面向展示字段如下。需要保持来源原值，派生字段附 `derivation_version` 或在 payload 中标注 `derived`，不能把推断包装成来源原文。

| 字段 | 语义/类型 | 示例或说明 |
|---|---|---|
| `source_id`, `registry_id`, `source_url` | 登记源身份 | `CDE`, `CTR20264674`，源链接 |
| `title`, `study_type`, `phase`, `status` | 标题、研究类型、分期、状态 | 不同源保留原状态并另存统一状态映射 |
| `indications` | `text[]`，适应症/疾病 | 胰腺导管腺癌 |
| `sponsor` | 机构/申办方原值 | 百济神州（上海）生物科技有限公司 |
| `countries` + `has_china_site` | 国家/地区及是否有中国站点 | 中国、国际多中心；不能从国家缺失推断“无中国中心” |
| `china_site_summary` | 来源中可支持的国内中心摘要 | 瑞金、华西等 15 家；保留“等 15 家”原表达 |
| `protocol_number` | 试验方案号 | `RMC-6236-304` |
| `subtype` | 病种亚型/病理分型 | `PDAC / 胰腺导管腺癌` |
| `modalities` | 治疗方式 `text[]` | 靶向治疗、化疗、手术、围术期 |
| `topic_keywords` | 主题关键词 `text[]` | `targets`: KRAS/RAS、新辅助/围术期；UI 搜索应包含它 |
| `interventions` | 干预/药物 `text[]` | Daraxonrasib 等源中药物/干预名 |
| `date_type`, `display_date`, `first_public_or_registered_on` | 分开保存日期类型、排序/展示日期和首次公开/注册日 | 避免把 NCT 最后更新日错当成首次注册日 |
| `inclusion_basis` | 纳入理由/来源注释 | “收录依据 · 登记标题”等 |
| `related_registry_ids` / link rows | 跨登记关联 | CDE `CTR20264674` ↔ NCT `NCT07252232`，关联依据“方案号一致” |
| `raw_source_payload` | 原始来源字段/有限 payload | 便于审计；限制体积和敏感内容 |

当前 CloudBase 仅把 `status`, `phase`, `first_registered_on` 等少数字段列化，其余卡片字段藏在 `payload jsonb`。建议 typed/searchable columns 覆盖上述展示和过滤字段，保留 JSONB 做源特有拓展；建立 GIN 索引给 arrays/JSON 搜索，并给 `(disease_code, source_id, registry_id)` 保持唯一。变更历史应保存旧版 payload 与 hash。

已核对的卡片样例（内容来自本地 2026-12-21 source snapshot，仅用于字段设计）：

```json
{
  "source_id": "CDE",
  "registry_id": "CTR20264674",
  "title": "Daraxonrasib 治疗已切除胰腺导管腺癌（PDAC）患者的 III 期研究",
  "indications": ["胰腺导管腺癌"],
  "sponsor": "百济神州（上海）生物科技有限公司",
  "countries": ["中国、国际多中心"],
  "has_china_site": true,
  "china_site_summary": "上海交通大学医学院附属瑞金医院、四川大学华西医院、天津医科大学肿瘤医院、山东大学齐鲁医院、哈尔滨医科大学附属肿瘤医院、北京协和医院 等 15 家",
  "protocol_number": "RMC-6236-304",
  "subtype": "PDAC / 胰腺导管腺癌",
  "modalities": ["靶向治疗", "化疗", "手术", "围术期"],
  "topic_keywords": ["KRAS / RAS", "围术期 / 新辅助"],
  "related_registry_ids": [{"source_id": "NCT", "registry_id": "NCT07252232", "basis": "方案号一致"}],
  "date_type": "update",
  "display_date": "2026-12-18",
  "first_public_or_registered_on": "2026-12-18",
  "inclusion_basis": "收录依据 · 登记标题"
}
```

同方案 NCT 记录以 NCT 自己的 sponsor、country list、source language 和 registry ID 独立保存，再由 link row 连接；不能把 CDE 的中文 sponsor/country/sites 直接覆盖到 NCT 原始记录。

六个来源快照的非空度（源文件原值统计，不能等同正确率）显示 `protocol`/`targets`/`cnSites` 覆盖不齐：pancreatic 1093/602/109，lung 2786/2163/419，ovarian 904/545/48，breast 3134/2120/215，biliary 403/268/47，gastric 795/656/143。空值必须是“未提供/待核”，不可自动补成肯定事实。统计值包括 fallback sponsor 文案，需在质量报告把 fallback 与来源实值分开。

## 临床基线和再分发门禁

- `xyb-trials-site` 是私有仓库且没有根 LICENSE。用户已确认其开发该项目并拥有该快照的使用和再分发权；其他第三方数据或采集渠道仍要逐来源核查。
- 六份 `built_v2.json` 快照合计 9,918 病种行，快照日 2026-12-21。当前已经存在于 public OSINT remote 的先前 commit 中；本轮未新增发布，也无需改写已有历史。
- Unified MCP 本地配置没有 `trialDatabase` 路径；其工作目录为空。实际发现：MCP `ctv.db` 有 1,434 条 `studies`（另有 1,258 change_log 事件）；MCP 目录的 ChiCTR 专病 DB 仅 1 行占位；另一独立 `unified_search_trials/corpora/chictr_pancreatic.db` 有 468 行。它们都是分源语料，不能单独作为六癌种 canonical full baseline。其可访问性和重建资格仍须逐来源核查。
- xyb weekly workflow 是每周一 UTC 01:00，采用 self-hosted Linux runner，并依赖 Unified MCP 路径、CDE cookie refresh 和可选 Mini API；OSIntel 不可复用这些运行依赖。其手动输入、并发、校验、失败不覆盖、部署 smoke-check 可作为机制参考。

Baseline reconciliation observations from the local source checkout:

| Candidate | Local scope / date | Count | Relation to 2026-12-21 six-cancer site snapshot |
|---|---|---:|---|
| xyb raw NCT `official.json` pools | Pancreatic 1,230; lung 3,360; ovarian 1,206; breast 4,056; biliary 652; gastric 983 | 11,487 disease-membership rows | Built six-cancer site contains 8,937 NCT disease-membership rows. Raw candidate pools cannot be imported without applying/reconciling the site’s disease matching and type filters. |
| xyb built NCT | Six-disease built cards | 8,937 disease-membership rows / 7,306 unique NCT IDs | Current CloudBase snapshot content for NCT source. |
| Unified MCP CTV index | `ctv.db`, 1,434 studies; broad registry index | 1,434 | Only 454 `nct` IDs overlap the 7,306 built NCT IDs; this is a different scope and cannot be appended as an equivalent baseline without disease/source reconciliation. |
| Unified MCP CDE local state | Pancreatic only, updated 2026-09-29 | 139 records | Six-cancer site has 178 CDE disease-membership rows / 149 unique IDs; only 4 IDs overlap. This is neither date-aligned nor a direct copy of the site’s CDE slice. |
| Unified-search ChiCTR archive | Pancreatic-only archive | 468 rows | 23 registration IDs overlap with 795 unique ChiCTR IDs in the site’s six-cancer cards; archive is not the site baseline and misses newer/other-disease records. |
| MCP configured ChiCTR corpus | One placeholder row | 1 | Not a usable baseline. |

These measured differences mean the current MCP installation is a set of source corpora/indexes, not a single configured six-cancer `trials.db`. The 9,918-row imported snapshot is still the current app bootstrap snapshot; a “complete MCP baseline” must be rebuilt as a source-qualified union with per-source cutoff and filtering rules, deduplicated by disease/source/registry ID and separately linked across registries. Do not append corpora blindly or overwrite the currently imported snapshot until reconciliation reports added/changed/retired IDs per source.

## 每日增量（建议日常每 12 小时触发）

```text
manual dispatch / GitHub Actions cron (12h)
  -> acquire global lock + record osintel_sync_runs(running)
  -> for each enabled source: request delta from last successful cursor with overlap window
  -> normalize source record + validate registry key / required fields / source URL
  -> canonicalize only meaningful public fields -> SHA-256
  -> same hash: unchanged; different hash: transactionally archive prior version and upsert current
  -> source-level count, duplicate, regression, schema and hash checks
  -> commit DB transaction; only then advance osintel_data_sources.cursor and last_success_at
  -> build immutable release manifest + data shards from DB; include source cutoffs and hash
  -> if redistribution rights are confirmed, publish to EdgeOne and smoke-check body/count/hash
  -> mark run success; on failure keep prior release, prior successful cursor and expose stale/error
```

Implementation rules:

1. Use source-specific API watermarks (e.g. NCT last update date) with an overlap period and idempotent keys. A cursor describes the last fully committed source window, never the last request attempted.
2. Hash stable normalized fields only: registry ID, title, status, phase, sponsor, protocol, indications, sites, locations, interventions, keywords, date semantics, and source evidence. Exclude `updated_at`, scrape time, random array ordering, and derived UI count. Sort arrays before hashing; retain exact source payload separately.
3. Upsert by source + registry ID + disease mapping. If an item changes, insert history keyed by record/hash in the same transaction. Do not delete records missing from a partial response; only source-specific explicit withdrawal can change status.
4. Per-source failures do not block unrelated sources and do not advance failed source cursors. Distinguish `partial` from `success`, show per-source last good cutoff, and keep previous published snapshot.
5. A GitHub-hosted runner is the preferred scheduler, with `workflow_dispatch` and an off-hour 12h cron, concurrency protection, timeout, retry with backoff, source-level validation, build, publish, then smoke checks. GitHub cron can be delayed; UI must display observed update time. Verify GitHub free allowances and source access before enabling.
6. CloudBase is the domestic canonical store candidate. Static EdgeOne release is a versioned read model, not a second master. Firebase replication is optional and only after source rights, residency, allowed regions and free quota are verified. No public JSON or DB snapshot publication until redistribution rights are proven.

## 两轮一致性检查结果

### Loop 1 — UI/API 到表

全部页面已在上方映射：clinical cards -> trials (currently not UI-connected); feed -> news/RSS (current file cache); resource map -> missing centers table; reports -> local saved-document metadata/mock report; manual submissions -> no persistence; auth/chat -> deployed tables; profile/LLM/settings -> browser-only; personalization and search -> ephemeral request, no query table. 第 1 轮发现 3 个必要候选（trial links、resource centers；manual submissions 仅在真实审核闭环启用时）及 1 个可推迟候选（system reports）。

### Loop 2 — 表到 UI/API

每张已部署表都有明确 owner：schema migrations -> deploy; trial entries/history -> clinical app/API (read接线缺失); data sources/sync runs -> scheduler/status (job接线缺失); RSS/news -> feed (DB接线缺失); user roles -> auth; privacy consents/conversations/messages -> consented chat sync. `patient_profiles` 不在实际 DB 且不得添加。`osintel_system_reports` 不在 DB，当前 report 是 mock；resource-center migration 尚未应用且没有已核实数据；人工投递尚无审核存储。没有需要为了“看起来完整”而加的地理层级表或个人设置表。

因此当前仍有部分差距：试验浏览页已读 CloudBase 快照；资源表读取已接线但未应用 migration、也没有核实过的资源中心记录；多个新闻/报告/Watchdog 页面依赖文件或 mock。本次不把未应用的 migration 或空资源表声称为线上闭环。
