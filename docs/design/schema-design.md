# 胰腺癌全球开源情报自主追踪与服务中心 (Pancreas OSINT) 数据库 Schema 设计

本系统采用 **Google Cloud Firestore (Enterprise Edition)** 作为持久化云端数据库。在系统设计中，通过明确的实体关系（ER）与严格的字段定义，补齐了医疗机构、前沿学术情报及患者脱敏健康画像的数据库存储与分类需求。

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

### 1.3 患者画像 (浏览器本地)

`PatientProfile` 由 `src/types.ts` 定义，完整内容保存在当前浏览器的 `localStorage`，不关联 Firebase UID，也不写入 Firestore/Supabase。登录、登出和切换账号都不会同步画像。

个性化研究请求默认不携带画像。用户在“我的”页面单独授权后，客户端只发送所选突变标签与可选城市；服务端再次过滤字段，IHC、治疗方案、疗效和补充描述不会进入检索请求。`SCHEMA_TABLE_GROUPS` 中保留的 `patient_profiles` 是历史 schema 清单项，不代表当前应用在远端持久化画像。

---

## 2. Firestore rules source state

`firestore.rules` denies all reads and writes to `patient_profiles`; `users/{userId}` remains owner-scoped and `resource_centers` remains public-read/authenticated-write. The profile denial is only in this repository: it has not been deployed, and existing remote profile documents have not been inspected or removed.
