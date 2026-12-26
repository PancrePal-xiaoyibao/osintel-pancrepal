# 胰腺癌全球开源情报自主追踪与服务中心 (Pancreas OSINT) 数据库 Schema 设计

本设计文件包含早期 Firestore schema 历史。当前主数据后端采用 CloudBase PostgreSQL；海外 Firebase 可承载认证和许可允许的公开数据备份。OSIntel 运行表定义见 `migrations/20261226032149_osintel_datasets.sql`。患者画像继续保存在浏览器，不写入 CloudBase 或 Firebase。

## 1. 核心集合 (Core Collections)

### 1.1 医疗机构资源中心 (`resource_centers`)
用于存储全球知名胰腺癌诊疗、研究与支持性机构。去除了对文本模糊嗅探关键字的依赖，增加了显式的分类标记字段 `explicitCategory`。

*   **路径**：`/resource_centers/{id}`
*   **数据模型 (Schema)**:
    ```typescript
    interface ResourceCenter {
      id: string;              // 唯一标示 ID (例如 "res-sh-fudan-tumor")
      name: string;            // 机构名称
      country: string;         // 国家及省市 (格式 "中国 (上海, China)")
      latitude: number;        // 地理坐标纬度，高精度浮点数
      longitude: number;       // 地理坐标经度，高精度浮点数
      specialties: string[];    // 核心医学特色/专长列表
      leadDoctors?: string[];  // 显式领衔专家/院士/教授名单
      type?: "clinical_center" | "research_hub" | "patient_guide"; // 机构学术底座类型
      explicitCategory: "treatment" | "complication" | "psychology" | "nutrition"; // 👈 显式硬编码分类字段
      description: string;     // 机构多维度深度诊疗实力描绘
      contact: string;         // 就诊卡挂号 ID、微信号或官方电子邮箱
      survivorResources?: string[]; // 该机构特供给病患的居家自救/营养配比攻略
    }
    ```

### 1.2 开源学术情报列表 (`osint_items`)
存储多源采集聚合的胰腺癌临床、突变及药物理论。

*   **路径**：`/osint_items/{id}`
*   **数据模型 (Schema)**:
    ```typescript
    interface OSINTItem {
      id: string;              // 唯一标识 ID (例如 "osint-1")
      title: string;           // 情报标题 (学术论文/行业审批/指南公告)
      url: string;             // 国际权威来源原文 URL 链接
      source: string;          // 采集数据源名称 (例如 "The Lancet Oncology")
      publishedAt: string;     // 情报发布时间 UTC 格式
      country: string;         // 所属国家或地区
      category: "drug" | "trial" | "surgery" | "nutrition" | "psychology" | "policy" | "patient_resource"; // 学术类型
      entities: string[];      // 识别出的核心突变靶点、药物或临床分期
      importanceScore: number; // 科学重要度权重评分 (0.0 - 10.0，在 UI 显式展示)
      summary: string;         // 经大模型学术翻译、病患无损转化的 Simplified Chinese 摘要
      evidenceLevel: "A" | "B" | "C" | "D"; // 牛津循证医学证据评级级
      clinicalTrialId?: string; // (可选) 国际临床注册试验注册号 (例如 "NCT04083235")
      clickable?: boolean;     // UI 是否可穿透查看详情
    }
    ```

### 1.3 患者画像与聊天正文

`PatientProfile` 由 `src/types.ts` 定义，完整内容保存在当前浏览器的 `localStorage`，不关联账号 UID，也不写入 Firestore、Firebase 或 CloudBase。登录、登出和切换账号都不会同步画像。

“我的”页面的个性化研究请求默认不携带画像；单独授权后该页面只发送突变标签与可选城市，服务端再次过滤字段。`OSINTChatView` 欢迎消息不再拼入突变、城市或治疗方案。CloudBase 聊天正文同步需要用户另行勾选同意；同步列仅有对话 ID、角色和正文，不含画像结构、LLM 配置或 API Key，疑似 Key 字符串会在写入前脱敏。撤回授权会停止之后的同步；已保存内容仍保留在账号下。历史 schema 清单曾包含 `patient_profiles`，但它从未属于当前 CloudBase 11 表迁移且已从运行契约移除；画像必须留在浏览器。本地表契约按“已部署/候选/仅本地”列于 `frontend-data-contract-2026-12-26.md`。

### 1.4 LLM 配置和传输

用户填写的提供商、模型、接口地址和 API Key 存在当前浏览器的 localStorage，不同步到应用的云数据库或备份。当前聊天和个性化请求会将配置及 API Key 放入请求体发送到 `/api/...`，服务端再请求模型提供商；本地保存不等于调用过程不传输。服务器还存在环境变量配置回退，需作为独立的服务器运营配置明确区分，并检查日志和持久化行为。用户自行输入的聊天内容也可能包含个人信息。

---

## 2. Firestore rules source state

`firestore.rules` denies all reads and writes to `patient_profiles`; `users/{userId}` permits only owner reads and language-only creates and updates. Resource centers are public-read with no client writes. Rules published to osintel-9261e (default), Singapore. No legacy project data migrated.
