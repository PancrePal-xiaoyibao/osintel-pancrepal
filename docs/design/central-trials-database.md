# 中心临床试验数据库与多渠道同步设计

版本日期：2026-12-26
目标环境：Tencent CloudBase Shanghai (`adequate-crane-d9g1u83s670d801d0`, PostgreSQL)
服务对象：OSIntel-PancrePal、`xyb-trials-site`、`unified_search_trials` 及后续小胰宝临床工具

## 1. 设计目标与定位

建立一个**共享只读、统一写入、零个人隐私**的中心临床试验数据库，避免多个应用各自抓取、各自维护 JSON 或 SQLite 副本造成口径漂移和重复维护。

- **多应用共享公共临床数据**：临床试验主表、变更历史、跨库关联表、渠道游标和同步日志作为公共底座，对外通过版本化只读视图暴露稳定契约。
- **应用私有数据严格隔离**：OSIntel 的新闻、RSS、用户角色、授权对话记录以及外部站点的留言板、使用统计分别保留在各自专属表中，不混入公共临床层。
- **写入权收敛与幂等合并**：默认由部署在同地域（上海）CloudBase 的 `trials-sync` 云函数每 12 小时执行多渠道增量采集并直写数据库。任何按渠道补充写入（如外部国内节点补充 CDE）必须走同一套 `(disease_code, source_id, registry_id)` + `content_hash` 幂等规则，且不得覆盖其他来源记录或已人工核对字段。
- **零个人数据红线**：中心公共临床库仅保存公开注册机构数据与元信息，绝不存储患者画像、突变配置、个人聊天正文或 LLM API Key。

## 2. 数据分层与表契约

### 2.1 公共共享层（核心物理表，已建于 `migrations/20261226032149_osintel_datasets.sql` 与 `20261226050000_trial_card_contract.sql`）

| 表名 | 作用 | 主键 / 唯一约束 | 写入方 |
| --- | --- | --- | --- |
| `public.osintel_trial_entries` | 六癌种（胰腺癌、肺癌、卵巢癌、乳腺癌、胆道癌、胃癌）临床试验主表，保留结构化卡片列与完整 JSONB `payload` | `PK (record_key)`，`UNIQUE (disease_code, source_id, registry_id)` | 仅 `trials-sync` 或授权服务角色 |
| `public.osintel_trial_history` | 记录每次 `content_hash` 变化时的历史快照，用于追踪招募状态变更与审计 | `PK (record_key, content_hash)` | 与主表同事务追加 |
| `public.osintel_trial_registry_links` | 跨登记库关联（同方案号、显式交叉引用、人工核验） | `UNIQUE (left_record_key, right_record_key)` | 迁移或同步脚本 |
| `public.osintel_data_sources` | 各采集渠道配置、增量游标 `cursor`、新鲜度状态 `freshness_status` 与最近成功时间 | `PK (source_key)` | `trials-sync` |
| `public.osintel_sync_runs` | 每次手动、定时或部署触发同步的执行记录（新增、更新、错误码、耗时） | `PK (run_id)` | `trials-sync` |

### 2.2 跨应用版本化只读视图（新增于 `migrations/20261226070000_central_trials_views.sql`）

外部应用和前端页面推荐读取版本化视图，后续底层物理表仅做向后兼容的增列演进，不破坏已上线消费者。

- `public.v1_public_trials`：汇总 `osintel_trial_entries` 的标准字段（`record_key`、`disease_code`、`source_id`、`registry_id`、`title`、`status`、`phase`、`indications`、`sponsor`、`countries`、`has_china_site`、`china_site_summary`、`protocol_number`、`subtype`、`modalities`、`topic_keywords`、`interventions`、`study_type`、`date_type`、`display_date`、`first_public_or_registered_on`、`source_url`、`snapshot_date`、`content_hash`、`updated_at`、`payload`）以及聚合后的 `related_registry_ids`。
- `public.v1_public_trial_sources`：公开各采集渠道的 `source_key`、`display_name`、`enabled`、`freshness_status`、`cursor_date`、`last_attempt_at`、`last_success_at`、`last_error_code`，供前端如实展示各渠道更新状态（不暴露任何 Cookie 或凭证）。

### 2.3 应用私有层（边界说明）

- OSIntel 私有表：`osintel_rss_feeds`、`osintel_news_items`、`osintel_user_roles`、`osintel_privacy_consents`、`osintel_chat_conversations`、`osintel_chat_messages`、`osintel_resource_centers`。
- 其他接入应用（如 `xyb-trials-site` 或小程序）：只能以只读角色访问 `v1_public_trials` 与 `v1_public_trial_sources`，如需自建留言或偏好表须使用各自独立前缀。

## 3. 内化多渠道采集架构

采集能力完全内化在 OSIntel 仓库的 `scripts/trials-adapters/` 下，运行时不依赖本机 Mac 或外部 `unified_search_trials` 仓库。

| 渠道 `source_key` | 对应 `source_id` | 接入方式 | 失败与降级策略 |
| --- | --- | --- | --- |
| `ctgov_v2` | `NCT` | 直连 ClinicalTrials.gov v2 REST API（六癌种增量窗口 + `src/lib/therapyEvidence.ts` 追踪 NCT 专项保鲜） | 单癌种失败记录错误并保留库内旧记录，不影响其他癌种 |
| `cde_cn` | `CDE` | 直连 `chinadrugtrials.org.cn` 表单检索与 HTML 表格解析（支持通过 `CDE_COOKIE` 环境变量注入合规 Cookie） | 命中验证码、403 或 429 时立即停止并标为 `stale`，保留库内现有 CDE 记录，不绕过验证码 |
| `chictr_cn` | `ChiCTR` | 直连 ChiCTR 在线检索接口（支持可选 `CHICTR_COOKIE` / `CHICTR_SEARCH_URL` 配置） | 命中 WAF 405 或限流时立即停止并标为 `stale`，保留库内现有 ChiCTR 记录 |
| `who_ictrp` | `NCT` / `ChiCTR` | 作为国际下界补充源解析标准化试验条目（不覆盖主库已有高质量字段） | 超时或无返回时标为 `stale`，不视为「无试验」 |

## 4. 幂等合并与防脏写规则

1. **主键维度**：按 `(disease_code, source_id, registry_id)` 唯一标识，保留跨癌种各自独立的业务上下文（如 9,918 条六癌种基线对应 8,250 个唯一登记号）。
2. **哈希判重**：对规范化记录计算 SHA-256 `content_hash`，哈希一致直接跳过写库。
3. **字段保鲜与防覆盖**：增量合并时，若新抓取结果缺少人工或前期归档补齐的 `subtype`、`modalities`、`targets`、`cnSites`、`other`，优先保留库内原有非空值。
4. **安全行数防缩水**：单次同步严禁删除或缩水任何癌种的基线记录数；发生异常时保留上一版可用数据，并在 `osintel_sync_runs` 与 `osintel_data_sources` 留痕。
5. **强制预演**：支持 `--dry-run`（CLI）与 `dryRun: true`（云函数入参），完整运行抓取与哈希比对并输出变更报告，但不写入数据库或磁盘。

## 5. 运行托管与成本控制

- **主调度**：部署于上海 CloudBase 的云函数 `trials-sync`（配置在 `cloudbaserc.json`），绑定 12 小时定时触发器（`0 0 1,13 * * * *`，对应北京时间 09:00 与 21:00），并支持人工按需调用。
- **写库通道**：云函数在同地域内通过 CloudBase 数据库凭证（环境变量注入，绝不写入代码库或前端包）直接写入 `osintel_trial_entries`、`osintel_trial_history`、`osintel_data_sources`、`osintel_sync_runs`。
- **用量与缓存边界**：当前体验版包含 3,000 资源点（有效至 2027-06-26）。OSIntel 前端已通过内存缓存避免跨页重复读取 9,918 条；外部高流量站点（如 `xyb-trials-site`）建议按定时从中心库导出静态 JSON 构建页面，而不是让终端浏览器直接并发打穿数据库。
- **海外副本**：如需服务海外无代理访问或灾备，可仅将 `v1_public_trials` 公开视图单向同步至 Firebase 或静态 CDN，不包含任何应用私有表。

## 6. 迁移、验证与回滚

- **迁移**：应用 `migrations/20261226070000_central_trials_views.sql`（纯增视图与幂等种子行，不改动已有 9,918 条记录）。
- **验证**：本地离线 fixture 测试多渠道归一化、跨源隔离合并、dry-run 无写盘以及模拟数据库直写；部署云函数后先执行一次 `dryRun: true` 验证上海节点外网连通性与耗时，再开启正式写入。
- **回滚**：视图迁移可直接 `DROP VIEW IF EXISTS public.v1_public_trials, public.v1_public_trial_sources` 回滚；云函数可停用定时触发器，数据库保留最后一次成功的完整记录。
