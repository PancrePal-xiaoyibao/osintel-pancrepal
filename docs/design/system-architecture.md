# OSIntel 整体架构

更新于 2026-12-26。此图包含目标设计，未标记为已验证的连接均不可视为已经上线。

```mermaid
flowchart TB
  subgraph browser[用户浏览器]
    UI[React 前端<br/>国内／海外切换]
    LOCAL[浏览器本地存储<br/>患者画像、匹配条件、LLM 配置和用户 Key]
    MATCH[本地检索与匹配<br/>规划]
    UI <--> LOCAL
    UI --> MATCH
  end
  EDGE[EdgeOne 静态前端<br/>现已部署]
  SNAP[公开数据版本快照<br/>规划]
  UI --> EDGE
  MATCH --> SNAP
  subgraph cn[国内服务区]
    CN[CloudBase Authentication<br/>体验版，登录方式待配置]
    CDB[CloudBase 数据库<br/>PostgreSQL 管理入口可见<br/>实例与费用待核实]
    CAP[CloudBase API 运行时<br/>Cloud Function / CloudRun<br/>免费额度与运行配置待核实]
    CN --> CAP
    CDB --> CAP
  end
  subgraph global[海外服务区]
    GLOBAL[Firebase Authentication<br/>海外登录]
    PREF[新加坡 Firestore<br/>海外公开数据副本候选]
  end
  UI --> CN
  UI --> GLOBAL
  subgraph sources[公开数据来源]
    TRIAL[临床试验登记来源]
    NEWS[新闻、文献与公告来源]
  end
  MCP[Unified Trials MCP 数据与采集能力<br/>一次性基线及代码迁入]
  COLLECT[OSINT 自有采集与标准化<br/>规划]
  JOB[GitHub Actions 手动／12 小时<br/>规划]
  TRIAL --> COLLECT
  NEWS --> COLLECT
  JOB --> COLLECT
  MCP -. 一次性基线和适配器迁入 .-> CDB
  MCP -. 来源适配与增量能力迁入 .-> COLLECT
  COLLECT --> CDB
  CDB -. 仅许可允许的公开数据版本副本<br/>备份尚未实施 .-> PREF
  CDB --> SNAP
  MODEL[用户选定的模型服务]
  UI -. 明示后发送请求及必要配置 .-> CAP
  CAP -. 模型请求 .-> MODEL
```

## 数据边界

- 患者画像、个人匹配条件以及用户填写的 LLM 配置与 Key 保存在浏览器，不进入 CloudBase、Firebase 或任何应用云备份。认证平台仍会保存账号相关信息。
- “我的”页面只有在单独授权后才向研究 API 发送突变标签和可选城市。用户输入的聊天内容按用户操作发送。
- **待修复**：当前 `OSINTChatView` 将突变、城市和治疗方案加入欢迎消息，并可能随聊天历史发往 API。不能把目标边界当作已实现。
- 调用时用户配置和 Key 当前随请求发送给 API；服务端可能还有独立的运营配置。后续需明确说明传输路径并核查日志、缓存及持久化。
- 国内 CloudBase 与海外 Firebase 账号相互独立，不自动合并。Firebase 可承载海外登录和海外可访问的公开数据副本；作为备份时只复制许可允许的公开临床／新闻数据及版本元数据，不复制个人画像、聊天、查询条件或模型 Key。备份尚未实施。
- CloudBase 环境 `adequate-crane-d9g1u83s670d801d0`（上海）当前为体验版，导入后套餐页显示 0.09/3,000 资源点、有效至 2027-06-26；这不能证明之后长期免费。邮箱密码认证已启用，Google/GitHub 仍关闭。PostgreSQL 已创建 OSIntel 11 张表及 16 条 RLS 策略，导入 9,918 条 2026-12-21 六癌种快照；SQL 分癌种计数、键唯一性及 JS SDK 公开读取均通过。CloudBase 作为主数据存储已落地，需继续关注套餐、网关调用和流量用量。
- 匿名访问令牌（Publishable Key）只用于浏览器 SDK 初始化，不代表访客已匿名登录。默认不要求匿名登录：公开临床资料可匿名读取静态版本；国内 CloudBase 邮箱密码已启用并接入代码；Google/GitHub 仍需 OAuth 凭据和回调配置后才能开放。后端 API 需验证用户会话；定时采集任务使用仅保存在服务端的任务凭据。不要把服务端管理密钥放进前端。
- CloudBase 是国内数据库与认证主路径；EdgeOne 保留静态前端。CloudBase API 运行时及 EdgeOne API 路由仍未部署，不能宣称线上 `/api/*` 已可用。Firebase 仅作海外认证和许可允许的公开数据备份候选，不复制画像、聊天或模型配置。公开数据源许可、备份费用与恢复流程仍待确认。
- 临床数据先识别 Unified Trials MCP 完整基线，再进行一致复制，后续采集由本项目独立维护。六癌种站点快照已核对为 9,918 条病种记录，尚需与原始数据核对后才能作为初始化基线。

## 当前交付状态

EdgeOne 构建与静态部署已验证；线上 `/api/*` 返回 SPA HTML，API 运行时未打通。CloudBase 邮箱密码已启用且前端接入代码存在，真实用户会话尚未验证。Schema、9,918 条数据和公开 SDK 读取已在 CloudBase 核验。聊天正文保存需要独立勾选授权；代码不写入 profile/LLM 配置/API Key，尚未在真实用户明确授权后验证写入和撤回。患者画像不写云端。此文件不表示线上 API 或聊天用户闭环已完成。
