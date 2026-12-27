export interface BilingualText {
  zh: string;
  en: string;
}

export interface GuidelineRegimen {
  stage: BilingualText;
  regimen: BilingualText;
  note: BilingualText;
}

export interface GuidelineSecondaryLink {
  label: BilingualText;
  url: string;
}

export interface GuidelineVerification {
  checkedAt: string;
  status: 'ok' | 'redirect' | 'unreachable' | 'pending';
  httpStatus?: number | null;
  resolvedUrl?: string;
  detectedVersion?: string | null;
  versionChanged?: boolean;
  latestPubmedId?: string | null;
  latestPubmedTitle?: string | null;
  error?: string | null;
}

export interface GuidelineAutoCheckConfig {
  pubmedQuery?: string;
  versionRegex?: string;
  trustedHosts: string[];
}

export interface GuidelineRecord {
  id: string;
  name: string;
  fullName: BilingualText;
  regionKey: 'usa' | 'europe' | 'uk' | 'japan' | 'china';
  region: BilingualText;
  latestVersion: BilingualText;
  releaseDate: BilingualText;
  primaryURL: string;
  secondaryURLs?: GuidelineSecondaryLink[];
  citation?: string;
  evidenceTier: 'High' | 'Moderate';
  description: BilingualText;
  keyUpdates: {
    zh: string[];
    en: string[];
  };
  recommendedRegimens: GuidelineRegimen[];
  tags: {
    zh: string[];
    en: string[];
  };
  autoCheck: GuidelineAutoCheckConfig;
  verification: GuidelineVerification;
}

export interface GuidelinesSnapshot {
  schemaVersion: number;
  updatedAt: string;
  schedule: 'monthly';
  nextScheduledCheck?: string;
  guidelines: GuidelineRecord[];
}

export const BASELINE_GUIDELINES_SNAPSHOT: GuidelinesSnapshot = {
  schemaVersion: 2,
  updatedAt: '2026-12-27T08:00:00Z',
  schedule: 'monthly',
  nextScheduledCheck: '2027-01-01T03:15:00Z',
  guidelines: [
    {
      id: 'nccn',
      name: 'NCCN',
      fullName: {
        zh: 'NCCN 肿瘤临床实践指南：胰腺导管腺癌',
        en: 'NCCN Clinical Practice Guidelines in Oncology: Pancreatic Adenocarcinoma',
      },
      regionKey: 'usa',
      region: { zh: '美国 (USA)', en: 'United States (NCCN)' },
      latestVersion: { zh: 'Version 4.2026', en: 'Version 4.2026' },
      releaseDate: { zh: '2026年9月（JNCCN 10月刊）', en: 'Sep 2026 (JNCCN Oct 2026)' },
      primaryURL: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455',
      secondaryURLs: [
        {
          label: { zh: 'JNCCN V4.2026 开放全文', en: 'JNCCN V4.2026 Open Access' },
          url: 'https://jnccn.org/view/journals/jnccn/24/10/article-e260046.xml',
        },
        {
          label: { zh: 'PubMed 索引 (PMID 42869082)', en: 'PubMed Record (PMID 42869082)' },
          url: 'https://pubmed.ncbi.nlm.nih.gov/42869082/',
        },
        {
          label: { zh: 'NCCN 患者版指南 PDF', en: 'NCCN Guidelines for Patients PDF' },
          url: 'https://www.nccn.org/patients/guidelines/content/PDF/pancreatic-patient.pdf',
        },
      ],
      citation: 'JNCCN 2026;24(10):e260046 · DOI: 10.6004/jnccn.2026.0046 · PMID: 42869082',
      evidenceTier: 'High',
      description: {
        zh: '全球胰腺导管腺癌诊疗风向标，更新频率最高、证据分级最细。2026 V4 版正式纳入泛 RAS(ON) 抑制剂 Daraxonrasib，并确立 NALIRIFOX 一线 1 类推荐与全面体细胞/胚系分子检测路径。',
        en: 'Global benchmark for pancreatic ductal adenocarcinoma management with rapid evidence-driven updates. Version 4.2026 incorporates the pan-RAS(ON) inhibitor daraxonrasib as subsequent therapy, establishes NALIRIFOX as Category 1 first-line therapy, and mandates comprehensive germline and somatic profiling.',
      },
      keyUpdates: {
        zh: [
          '2026年9月 V4.2026 核心新增：继 FDA 于 2026年8月批准后，将泛 RAS(ON) 抑制剂 Daraxonrasib 纳入局部晚期、转移性及术后复发胰腺癌的后续治疗推荐（基于 III 期 RASolute 302：mOS 13.2 vs 6.6 个月，mPFS 7.3 vs 3.5 个月，ORR 31.6% vs 11.2%）。',
          '一线系统治疗：基于 NAPOLI-3 III 期研究，推荐 NALIRIFOX（脂质体伊立替康 + 5-FU/LV + 奥沙利铂）作为转移性 PDAC 1 类首选方案，并外推用于局部晚期疾病（2A 类）。',
          '全面分子检测与罕见靶点：推荐所有患者进行胚系与体细胞 NGS 检测；针对 KRAS 野生型及特定融合/突变，覆盖 NRG1（Zenocutuzumab）、NTRK、RET、BRAF、HER2（T-DXd）、KRAS G12C 及 DPYD 代谢酶基因检测提示。',
          '围手术期与支持治疗：明确术后辅助化疗应在术后 12 周内、体能充分恢复后启动以保证完成 6 周期疗程（ESPAC-3 依据）；强调胰酶替代疗法（PERT）与早期症状/营养管理。',
        ],
        en: [
          'Version 4.2026 landmark addition: Following FDA approval in Aug 2026, adds pan-RAS(ON) inhibitor daraxonrasib as subsequent therapy for locally advanced, metastatic, and recurrent PDAC (Phase III RASolute 302: mOS 13.2 vs 6.6 mo, mPFS 7.3 vs 3.5 mo, ORR 31.6% vs 11.2%).',
          'First-line systemic therapy: Recommends NALIRIFOX (liposomal irinotecan + 5-FU/LV + oxaliplatin) as Category 1 first-line therapy for metastatic PDAC (NAPOLI-3), extrapolated to locally advanced disease (Category 2A).',
          'Universal molecular profiling: Recommends germline and somatic NGS for all patients, covering actionable targets including NRG1 (zenocutuzumab), NTRK, RET, BRAF, HER2 (trastuzumab deruxtecan), KRAS G12C, and DPYD testing guidance.',
          'Adjuvant & supportive care: Recommends initiating adjuvant chemotherapy within 12 weeks after adequate surgical recovery to maximize full 6-cycle completion (ESPAC-3), alongside structured PERT and supportive care.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '转移性一线 (ECOG 0-1)', en: 'Metastatic 1L (ECOG 0-1)' },
          regimen: {
            zh: 'NALIRIFOX（1类）、mFOLFIRINOX（1类）或 吉西他滨 + 白蛋白紫杉醇（1类）',
            en: 'NALIRIFOX (Cat 1), mFOLFIRINOX (Cat 1), or Gemcitabine + Nab-Paclitaxel (Cat 1)',
          },
          note: {
            zh: '依据体能状态、周围神经病变风险与药物可及性个体化选择；BRCA1/2 或 PALB2 突变优先含铂方案。',
            en: 'Select based on performance status, neuropathy risk, and access; platinum-based regimens preferred for BRCA1/2 or PALB2 mutations.',
          },
        },
        {
          stage: { zh: '经治后二线/后续治疗', en: 'Subsequent Therapy (2L+)' },
          regimen: {
            zh: 'Daraxonrasib（泛 RAS 抑制剂，新增推荐）或 脂质体伊立替康 + 5-FU/LV',
            en: 'Daraxonrasib (pan-RAS(ON) inhibitor, newly added) or Liposomal Irinotecan + 5-FU/LV',
          },
          note: {
            zh: 'Daraxonrasib 适用于既往接受过至少一线系统治疗或不适合多药化疗的转移性/复发患者；亦可优先评估临床试验。',
            en: 'Daraxonrasib recommended for previously treated metastatic/recurrent disease or patients unsuitable for multiagent chemotherapy; clinical trials remain preferred.',
          },
        },
        {
          stage: { zh: '维持治疗 (BRCA1/2)', en: 'Maintenance (BRCA1/2)' },
          regimen: {
            zh: '奥拉帕利（Olaparib）',
            en: 'Olaparib',
          },
          note: {
            zh: '用于含铂一线化疗 ≥16 周且无疾病进展的胚系/体细胞 BRCA1/2 突变患者。',
            en: 'For germline/somatic BRCA1/2-mutated disease without progression after >=16 weeks of first-line platinum chemotherapy.',
          },
        },
      ],
      tags: {
        zh: ['Version 4.2026', 'Daraxonrasib', 'NALIRIFOX', 'mFOLFIRINOX', 'BRCA1/2', 'NGS检测'],
        en: ['Version 4.2026', 'Daraxonrasib', 'NALIRIFOX', 'mFOLFIRINOX', 'BRCA1/2', 'NGS'],
      },
      autoCheck: {
        pubmedQuery: '"Pancreatic Adenocarcinoma, Version"[Title] AND "NCCN"[Title]',
        versionRegex: 'Version\\s+\\d+\\.20\\d{2}',
        trustedHosts: ['www.nccn.org', 'nccn.org', 'jnccn.org'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1455',
        detectedVersion: 'Version 4.2026',
        versionChanged: false,
        latestPubmedId: '42869082',
        latestPubmedTitle: 'Pancreatic Adenocarcinoma, Version 4.2026, NCCN Clinical Practice Guidelines In Oncology.',
      },
    },
    {
      id: 'esmo',
      name: 'ESMO',
      fullName: {
        zh: 'ESMO 欧洲肿瘤内科学会胰腺癌临床实践指南及快速更新',
        en: 'ESMO Clinical Practice Guideline: Pancreatic Cancer (with 2025/2026 Express Updates)',
      },
      regionKey: 'europe',
      region: { zh: '欧洲 (Europe)', en: 'Europe (ESMO)' },
      latestVersion: { zh: '2023 CPG + 2026.08 快速更新', en: '2023 CPG + Aug 2026 Express Update' },
      releaseDate: { zh: '2026年8月（快速更新）', en: 'Aug 2026 (Express Update)' },
      primaryURL: 'https://www.esmo.org/guidelines/esmo-clinical-practice-guideline-pancreatic-cancer',
      secondaryURLs: [
        {
          label: { zh: '2026 Daraxonrasib 快速更新 PubMed (PMID 42617733)', en: '2026 Daraxonrasib Express Update (PMID 42617733)' },
          url: 'https://pubmed.ncbi.nlm.nih.gov/42617733/',
        },
        {
          label: { zh: '主指南 PubMed (PMID 37678671)', en: 'Core CPG PubMed (PMID 37678671)' },
          url: 'https://pubmed.ncbi.nlm.nih.gov/37678671/',
        },
      ],
      citation: 'Ann Oncol 2026 (DOI: 10.1016/j.annonc.2026.08.003) · ESMO Open 2025 (10.1016/j.esmoop.2025.104528)',
      evidenceTier: 'High',
      description: {
        zh: '欧洲肿瘤内科学会权威指南，兼顾循证等级与生活质量结局。2025年4月快速更新纳入一线 NALIRIFOX，2026年8月快速更新率先推荐 Daraxonrasib 用于 RAS G12 突变经治转移性 PDAC。',
        en: 'Authoritative European Society for Medical Oncology guideline balancing survival benefit and quality-of-life outcomes. Updated via Express Updates in Apr 2025 (first-line NALIRIFOX) and Aug 2026 (daraxonrasib for RAS G12-mutated metastatic PDAC).',
      },
      keyUpdates: {
        zh: [
          '2026年8月 Express Update（Annals of Oncology）：推荐 Daraxonrasib 300 mg 每日一次 [I, A] 用于化疗失败后、携带 RAS G12 突变且 ECOG 0-1 的转移性 PDAC 患者（RASolute 302：mOS 13.2 vs 6.6 个月，HR 0.40，显著延迟疼痛与生活质量恶化）。',
          '2025年4月 Express Update（ESMO Open）：基于一线脂质体伊立替康获批，更新转移性胰腺癌一线与二线算法，纳入 NALIRIFOX 方案。',
          '确诊即测序：推荐所有不可切除 PDAC 患者在诊断阶段即完成肿瘤分子图谱分析，明确 KRAS G12D/G12V/G12R/G12C、KRAS 野生型及其他可靶向变异。',
          '围手术期原则：可切除术后 8-12 周内启动 6 个月 mFOLFIRINOX 辅助化疗；交界可切除强烈推荐经 MDT 评估后行新辅助系统治疗而非直接手术。',
        ],
        en: [
          'Aug 2026 Express Update (Annals of Oncology): Recommends daraxonrasib 300 mg once daily [I, A] after chemotherapy failure in RAS G12-mutated metastatic PDAC with ECOG 0-1 (RASolute 302: mOS 13.2 vs 6.6 mo, HR 0.40, delaying pain and QoL deterioration).',
          'Apr 2025 Express Update (ESMO Open): Updates first- and second-line metastatic algorithms following approval of first-line liposomal irinotecan (NALIRIFOX).',
          'Upfront molecular profiling: Recommends tumor molecular profiling at diagnosis for all unresectable PDAC to identify RAS G12 subtypes, KRAS wild-type fusions, and BRCA alterations.',
          'Perioperative pathway: Reaffirms 6 months of adjuvant mFOLFIRINOX within 8-12 weeks of R0/R1 resection, and MDT-guided neoadjuvant therapy over upfront surgery for borderline resectable disease.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '术后辅助 (R0/R1)', en: 'Adjuvant (Post-resection)' },
          regimen: { zh: 'mFOLFIRINOX（6 个月）', en: 'mFOLFIRINOX (6 months)' },
          note: {
            zh: 'ECOG 0-1 患者首选 [I, A]；体能欠佳或高龄患者可选吉西他滨 + 卡培他滨。',
            en: 'Preferred for ECOG 0-1 [I, A]; gemcitabine + capecitabine is an alternative for frail or older patients.',
          },
        },
        {
          stage: { zh: '转移性二线 (RAS G12 突变)', en: 'Metastatic 2L (RAS G12-mutated)' },
          regimen: { zh: 'Daraxonrasib 300 mg QD [I, A]', en: 'Daraxonrasib 300 mg QD [I, A]' },
          note: {
            zh: 'ESMO 2026 快速更新限定于 RAS G12 突变且 ECOG 0-1 人群；欧盟已于 2026年11月获批上市。',
            en: 'ESMO 2026 Express Update focuses on RAS G12-mutated ECOG 0-1 patients; EU approval granted in Nov 2026.',
          },
        },
      ],
      tags: {
        zh: ['2026快速更新', 'Daraxonrasib', 'NALIRIFOX', 'RAS G12', 'MDT', '生活质量'],
        en: ['2026 Express Update', 'Daraxonrasib', 'NALIRIFOX', 'RAS G12', 'MDT', 'QoL'],
      },
      autoCheck: {
        pubmedQuery: '"ESMO Clinical Practice Guideline"[Title] AND "pancreatic"[Title]',
        versionRegex: '20\\d{2}',
        trustedHosts: ['www.esmo.org', 'esmo.org', 'pubmed.ncbi.nlm.nih.gov'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'https://www.esmo.org/guidelines/esmo-clinical-practice-guideline-pancreatic-cancer',
        detectedVersion: '2026 Express Update',
        versionChanged: false,
        latestPubmedId: '42617733',
        latestPubmedTitle: 'ESMO Clinical Practice Guideline Express Update on daraxonrasib in the treatment of metastatic pancreatic cancer.',
      },
    },
    {
      id: 'csco',
      name: 'CSCO',
      fullName: {
        zh: 'CSCO 中国临床肿瘤学会胰腺癌诊疗指南（2026版）',
        en: 'CSCO Guidelines for Diagnosis and Treatment of Pancreatic Cancer (2026 Edition)',
      },
      regionKey: 'china',
      region: { zh: '中国 (CSCO)', en: 'China (CSCO)' },
      latestVersion: { zh: '2026 版', en: '2026 Edition' },
      releaseDate: { zh: '2026年9月（第29届 CSCO 年会）', en: 'Sep 2026 (29th CSCO Annual Meeting)' },
      primaryURL: 'https://www.csco.org.cn/',
      citation: 'CSCO 胰腺癌专家委员会 · 2026年9月济南发布（WHO 2026 病理标准）',
      evidenceTier: 'High',
      description: {
        zh: '贴合中国人群耐受性与医保药物可及性的本土权威规范。2026 版篇幅扩容约 40%，重点重构分子检测、局部进展期系统治疗与转移性 PDAC 一线/RAS 抑制剂三大决策表。',
        en: 'China’s flagship oncology guideline integrating evidence grade, expert consensus, and domestic drug accessibility. The 2026 edition expands by ~40% and overhauls decision tables for molecular testing, LAPC systemic therapy, and metastatic PDAC/RAS inhibitors.',
      },
      keyUpdates: {
        zh: [
          '转移性一线与二线升级：NALIRIFOX 方案由 II 级升为 I 级推荐（结合 NAPOLI-3 及中国 HE072-CSP-004 研究）；二线新增 KRAS 抑制剂推荐，并将脂质体伊立替康更新为含脂质体伊立替康（II）+ 5-FU/LV。',
          '局部进展期（LAPC）突破：化疗联合肿瘤电场治疗（TTFields）由 III 级跃升为 I 级推荐；KRAS 野生型患者 I 级推荐新增吉西他滨 + 尼妥珠单抗（NOTABLE III 期 mOS 10.9 vs 8.5 个月）。',
          '可切除性三维立体评估：结合解剖学（动脉接触 ≤90°）、生物学行为（CA19-9、肿瘤负荷、治疗敏感度）与全身状况；基于 NORPACT-1 与 PREOPANC-2，可切除 PDAC 仍不常规推荐新辅助，仅高危者个体化评估。',
          '专章扩容与减黄规范：新增胰腺神经内分泌癌（PNEC）、中医、HIFU 与胃流出道梗阻专章；明确梗阻性黄疸首选 ERCP 联合自膨式金属支架（SEMS），失败时选用 PTCD 或 EUS-BD。',
        ],
        en: [
          'Metastatic 1L/2L upgrades: Upgrades NALIRIFOX from Grade II to Grade I (backed by NAPOLI-3 and China HE072-CSP-004); adds KRAS inhibitors in 2L and updates liposomal irinotecan / liposomal irinotecan (II) + 5-FU/LV.',
          'LAPC advances: Elevates TTFields + chemotherapy from Grade III to Grade I; adds gemcitabine + nimotuzumab as Grade I for KRAS wild-type patients (NOTABLE Phase III, mOS 10.9 vs 8.5 mo).',
          '3D resectability definition: Integrates anatomy (arterial contact <=90 deg), biology (CA19-9, tumor burden, treatment sensitivity), and performance status; limits neoadjuvant therapy in resectable PDAC to high-risk cases (NORPACT-1 / PREOPANC-2).',
          'Expanded chapters & biliary drainage: Adds dedicated chapters for PNEC, TCM, HIFU, and gastric outlet obstruction; recommends ERCP + SEMS first-line for obstructive jaundice, with PTCD or EUS-BD as alternatives.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '局部进展期 (LAPC)', en: 'Locally Advanced (LAPC)' },
          regimen: {
            zh: '系统化疗 + 肿瘤电场治疗（I 级）；KRAS 野生型可选 吉西他滨 + 尼妥珠单抗（I 级）',
            en: 'Systemic Chemo + TTFields (Grade I); Gemcitabine + Nimotuzumab for KRAS wild-type (Grade I)',
          },
          note: {
            zh: '结合中国人群 NOTABLE 与 PANOVA-3 证据，兼顾国内临床可及性。',
            en: 'Grounded in NOTABLE and PANOVA-3 evidence tailored to domestic accessibility.',
          },
        },
        {
          stage: { zh: '转移性一线 / 二线', en: 'Metastatic 1L / 2L' },
          regimen: {
            zh: '一线 NALIRIFOX / AG / mFOLFIRINOX（I 级）；二线 脂质体伊立替康 + 5-FU/LV 或 KRAS 抑制剂',
            en: '1L: NALIRIFOX / AG / mFOLFIRINOX (Grade I); 2L: Liposomal Irinotecan + 5-FU/LV or KRAS inhibitor',
          },
          note: {
            zh: '同步纳入 AG + 安罗替尼 + 派安普利单抗、AG + 索凡替尼 + 卡瑞利珠单抗作为 III 级探索推荐。',
            en: 'Also lists AG + anlotinib + penpulimab and AG + surufatinib + camrelizumab as Grade III options.',
          },
        },
      ],
      tags: {
        zh: ['2026版', 'NALIRIFOX', 'TTFields', '尼妥珠单抗', 'KRAS抑制剂', '中国本土化'],
        en: ['2026 Edition', 'NALIRIFOX', 'TTFields', 'Nimotuzumab', 'KRAS Inhibitor', 'China'],
      },
      autoCheck: {
        pubmedQuery: '"CSCO"[Title] AND "pancreatic"[Title]',
        versionRegex: '20\\d{2}',
        trustedHosts: ['www.csco.org.cn', 'csco.org.cn'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'https://www.csco.org.cn/',
        detectedVersion: '2026 版',
        versionChanged: false,
      },
    },
    {
      id: 'caca',
      name: 'CACA',
      fullName: {
        zh: '中国抗癌协会（CACA）胰腺癌整合诊治指南（2026版）',
        en: 'CACA Holistic Integrative Management Guidelines for Pancreatic Cancer (2026 Edition)',
      },
      regionKey: 'china',
      region: { zh: '中国 (CACA)', en: 'China (CACA)' },
      latestVersion: { zh: '2026 版', en: '2026 Edition' },
      releaseDate: { zh: '2026年9月（2026 CCHIO）', en: 'Sep 2026 (CCHIO 2026)' },
      primaryURL: 'http://www.caca.org.cn/',
      citation: '中国抗癌协会胰腺癌专业委员会 · 2026年9月广州发布（整合防-筛-诊-治-康全流程）',
      evidenceTier: 'Moderate',
      description: {
        zh: '突出“MDT to HIM”整合医学理念，2026 版纳入截至 2026年8月的最新证据，围绕“精准分层、动态评估、全程整合”覆盖高危早筛、微创外科质控、转化治疗及中西医/营养康复。',
        en: 'Centers on the “MDT to HIM” holistic integrative model. The 2026 edition incorporates evidence through Aug 2026 around precision stratification, dynamic reassessment, high-risk screening, minimally invasive surgical QC, and rehabilitation.',
      },
      keyUpdates: {
        zh: [
          '2026 版核心升级：“精准分层、动态评估、全程整合”，在解剖分期基础上联合生物学指标与体能状态，强调新辅助与转化治疗过程中的动态再评估。',
          '高危人群早筛与标志物联合：细化家族遗传、新发糖尿病、慢性胰腺炎等高危人群筛查时机与随访，推荐 CA19-9 联合 CEA、CA125 及 EUS/MRI 协同诊断。',
          '外科质控与本土联合方案：规范微创胰腺外科适应证与淋巴结清扫数量（建议 ≥15 枚）；整合索凡替尼联合转化/一线探索方案及 KRAS 野生型尼妥珠单抗方案。',
          '全周期支持康复：同步规范癌痛三阶梯管理、胰酶替代与肠内营养、心理舒缓及中医扶正减毒康复路径。',
        ],
        en: [
          '2026 core theme: Precision stratification, dynamic reassessment during neoadjuvant/conversion therapy, and full-course integration across anatomy, biology, and fitness.',
          'High-risk screening & diagnostics: Refines screening triggers for hereditary risk and chronic pancreatitis; combines CA19-9 with CEA/CA125 alongside contrast CT, EUS, and MRI/MRCP.',
          'Surgical QC & domestic regimens: Standardizes minimally invasive pancreas surgery quality control (>=15 lymph nodes) and integrates surufatinib-based and nimotuzumab-based regimens.',
          'Holistic supportive care: Integrates pain management, PERT/enteral nutrition, psychosocial care, and traditional Chinese medicine supportive rehabilitation.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '围手术期与整合康复', en: 'Perioperative & Integrative Rehab' },
          regimen: {
            zh: 'MDT to HIM 规范手术（≥15 枚淋巴结）+ 个体化辅助化疗 + 营养/中医协同',
            en: 'MDT to HIM Standardized Surgery (>=15 LN) + Tailored Adjuvant Chemo + Nutrition/TCM Support',
          },
          note: {
            zh: '术后每 2-3 个月动态监测 CA19-9 与影像学，同步评估体重、肌少症与胰酶剂量。',
            en: 'Monitor CA19-9 and imaging every 2-3 months post-op alongside body weight, sarcopenia, and PERT dosing.',
          },
        },
      ],
      tags: {
        zh: ['2026版', '整合医学', '精准分层', '高危筛查', '营养康复', 'MDT to HIM'],
        en: ['2026 Edition', 'Integrative Oncology', 'Stratification', 'Screening', 'Nutrition', 'MDT to HIM'],
      },
      autoCheck: {
        pubmedQuery: '"CACA"[Title] AND "pancreatic"[Title]',
        versionRegex: '20\\d{2}',
        trustedHosts: ['www.caca.org.cn', 'caca.org.cn'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'http://www.caca.org.cn/',
        detectedVersion: '2026 版',
        versionChanged: false,
      },
    },
    {
      id: 'jps',
      name: 'JPS',
      fullName: {
        zh: '日本胰腺学会（JPS）胰腺癌临床实践指南（2025版）',
        en: 'Japan Pancreas Society Clinical Practice Guidelines for Pancreatic Cancer (2025 Edition)',
      },
      regionKey: 'japan',
      region: { zh: '日本 (Japan)', en: 'Japan (JPS)' },
      latestVersion: { zh: '2025 版（2026英文摘要）', en: '2025 Edition (2026 Synopsis)' },
      releaseDate: { zh: '2025年7月（英文版 2026年1月）', en: 'Jul 2025 (English Synopsis Jan 2026)' },
      primaryURL: 'https://pubmed.ncbi.nlm.nih.gov/41342569/',
      secondaryURLs: [
        {
          label: { zh: '日本胰腺学会官网 (JPS)', en: 'Japan Pancreas Society Website' },
          url: 'https://www.suizou.org/',
        },
      ],
      citation: 'Pancreas 2026;55(1):e120-e133 · DOI: 10.1097/MPA.0000000000002600 · PMID: 41342569',
      evidenceTier: 'High',
      description: {
        zh: '代表东亚人群（与我国患者体质及药物代谢特征高度相近）的严谨 GRADE 循证规范。2025 版涵盖 8 大领域、63 项临床问题与 99 条共识声明，首次独立强化“患者与公众参与”板块。',
        en: 'Rigorous GRADE-based East Asian clinical guideline closely aligned with Chinese patient tolerability and pharmacology. The 2025 edition covers 8 domains, 63 clinical questions, and 99 statements, including a dedicated patient involvement domain.',
      },
      keyUpdates: {
        zh: [
          '2025 版全面修订（英文摘要 2026年1月发表于 Pancreas）：覆盖诊断、外科、辅助、放疗、药物、支架引流、支持姑息及患者参与 8 大领域，共计 63 个临床问题（CQ）与 99 条声明。',
          '可切除标准路径：延续并巩固 GS（吉西他滨 + 替吉奥 S-1）术前新辅助化疗（Prep-02/JSAP-05）联合根治术及术后 S-1 口服辅助化疗（JASPAC-01）的东亚特色方案。',
          '以患者生活质量为中心的手术边界：强调扩大清扫缺乏明确生存获益，主张规范化手术范围与高容量中心质控。',
          '东亚剂量优化：针对 FOLFIRINOX 等强效方案细化减量与预防性升白管理，降低东亚人群严重骨髓抑制风险。',
        ],
        en: [
          '2025 full revision (English synopsis in Pancreas, Jan 2026): Spans 8 domains (diagnosis, surgery, adjuvant, radiation, drug therapy, stenting, supportive care, and patient involvement) with 63 clinical questions and 99 statements.',
          'Resectable East Asian standard: Reinforces neoadjuvant GS (gemcitabine + S-1, Prep-02/JSAP-05) followed by resection and adjuvant oral S-1 (JASPAC-01).',
          'Patient-centered surgical boundaries: Advises against routine extended resection lacking survival benefit while prioritizing QoL and surgical certification.',
          'East Asian dose calibration: Details modified FOLFIRINOX dosing and proactive G-CSF prophylaxis to reduce severe neutropenia.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '可切除新辅助', en: 'Resectable Neoadjuvant' },
          regimen: { zh: 'GS 方案（吉西他滨 + 替吉奥 S-1）2 周期', en: 'GS Regimen (Gemcitabine + S-1) x 2 cycles' },
          note: {
            zh: 'Prep-02/JSAP-05 III 期证实在日本可切除人群中显著改善总生存期。',
            en: 'Prep-02/JSAP-05 Phase III demonstrated significant OS improvement in resectable PDAC.',
          },
        },
        {
          stage: { zh: '术后辅助化疗', en: 'Adjuvant Therapy' },
          regimen: { zh: '替吉奥 S-1 单药口服（6 个月）', en: 'Oral S-1 Monotherapy (6 months)' },
          note: {
            zh: 'JASPAC-01 经典方案，东亚人群耐受性佳、依从性高。',
            en: 'JASPAC-01 standard with superior tolerability and adherence in East Asian populations.',
          },
        },
      ],
      tags: {
        zh: ['2025版', '替吉奥S-1', 'GS新辅助', 'GRADE循证', '东亚人群'],
        en: ['2025 Edition', 'S-1', 'GS Neoadjuvant', 'GRADE', 'East Asian'],
      },
      autoCheck: {
        pubmedQuery: '"Japan Pancreas Society"[Title] AND "Pancreatic Cancer"[Title] AND "Guidelines"[Title]',
        versionRegex: '20\\d{2}',
        trustedHosts: ['pubmed.ncbi.nlm.nih.gov', 'www.suizou.org', 'suizou.org'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'https://pubmed.ncbi.nlm.nih.gov/41342569/',
        detectedVersion: '2025 Edition',
        versionChanged: false,
        latestPubmedId: '41342569',
        latestPubmedTitle: 'Clinical Practice Guidelines for Pancreatic Cancer 2025 From the Japan Pancreas Society: A Synopsis.',
      },
    },
    {
      id: 'asco',
      name: 'ASCO',
      fullName: {
        zh: 'ASCO 美国临床肿瘤学会胰腺癌临床实践指南系列',
        en: 'ASCO Clinical Practice Guidelines: Potentially Curable, Locally Advanced & Metastatic Pancreatic Cancer',
      },
      regionKey: 'usa',
      region: { zh: '美国 (ASCO)', en: 'United States (ASCO)' },
      latestVersion: { zh: '系列指南（持续活体评估）', en: 'Guideline Series (Living Review)' },
      releaseDate: { zh: '2020-2026 持续更新', en: '2020-2026 Living Updates' },
      primaryURL: 'https://www.asco.org/practice-patients/guidelines/gastrointestinal-cancer',
      citation: 'J Clin Oncol · ASCO Gastrointestinal Cancer Guidelines',
      evidenceTier: 'High',
      description: {
        zh: '美国临床肿瘤学会按“潜在可切除 / 局部晚期 / 转移性”三部分发布的循证指南，强调早期胚系与体细胞基因检测、早期姑息治疗介入与多学科决策。',
        en: 'American Society of Clinical Oncology guideline suite spanning potentially curable, locally advanced, and metastatic pancreatic cancer, emphasizing early genomic testing, palliative care integration, and multidisciplinary evaluation.',
      },
      keyUpdates: {
        zh: [
          '初始评估即行分子检测：强推荐在初次诊断评估阶段即完成胚系与体细胞基因检测（MSI-H/dMMR、BRCA1/2、NTRK 融合等），确保一线进展后能无缝衔接靶向或免疫治疗。',
          '早期姑息治疗整合：推荐所有转移性或症状负担较重的胰腺癌患者在确诊早期即同步接入多学科姑息与疼痛/营养支持团队。',
          '明确分期驱动路径：分别针对潜在可切除、局部晚期与转移性患者给出系统治疗、放化疗及二线换药的强弱推荐等级。',
        ],
        en: [
          'Upfront genomic testing: Strongly recommends germline and somatic testing (MSI-H/dMMR, BRCA1/2, NTRK fusions) during initial workup so targeted/immunotherapy options are ready immediately upon progression.',
          'Early palliative integration: Recommends early multidisciplinary palliative, pain, and nutritional care alongside active anticancer therapy.',
          'Stage-specific pathways: Provides structured strength-of-recommendation guidance separately for potentially curable, locally advanced, and metastatic disease.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '分子分型驱动后线', en: 'Biomarker-Driven 2L+' },
          regimen: {
            zh: 'dMMR/MSI-H → 帕博利珠单抗；NTRK 融合 → 拉罗替尼/恩曲替尼；BRCA → 奥拉帕利维持',
            en: 'dMMR/MSI-H -> Pembrolizumab; NTRK -> Larotrectinib/Entrectinib; BRCA -> Olaparib maintenance',
          },
          note: {
            zh: '强调在初始评估即送检，避免二线决策时等待报告延误治疗窗口。',
            en: 'Order profiling upfront to avoid treatment delays when transitioning to second-line therapy.',
          },
        },
      ],
      tags: {
        zh: ['ASCO', '胚系检测', 'MSI-H', 'NTRK', '早期姑息治疗'],
        en: ['ASCO', 'Germline Testing', 'MSI-H', 'NTRK', 'Early Palliative Care'],
      },
      autoCheck: {
        pubmedQuery: '"ASCO"[Title] AND "Pancreatic"[Title] AND "Guideline"[Title]',
        versionRegex: '20\\d{2}',
        trustedHosts: ['www.asco.org', 'asco.org', 'ascopubs.org'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'https://www.asco.org/practice-patients/guidelines/gastrointestinal-cancer',
        detectedVersion: 'ASCO GI Series',
        versionChanged: false,
      },
    },
    {
      id: 'nice',
      name: 'NICE NG85',
      fullName: {
        zh: '英国国家卫生与临床优化研究所（NICE）成人胰腺癌诊疗指南 NG85',
        en: 'NICE Guideline [NG85]: Pancreatic Cancer in Adults: Diagnosis and Management',
      },
      regionKey: 'uk',
      region: { zh: '英国 (UK - NICE)', en: 'United Kingdom (NICE)' },
      latestVersion: { zh: 'NG85（持续监测更新）', en: 'NG85 (Surveillance Maintained)' },
      releaseDate: { zh: '英国 NHS 现行标准', en: 'Current UK NHS Standard' },
      primaryURL: 'https://www.nice.org.uk/guidance/ng85',
      citation: 'NICE Guideline NG85 · National Institute for Health and Care Excellence',
      evidenceTier: 'High',
      description: {
        zh: '英国 NHS 体系胰腺癌诊疗与支持照护标准，尤其在胰腺外分泌功能不全（PERT）处方、胆道支架选择、心理支持与营养师早期介入方面具有极高实操参考价值。',
        en: 'UK NHS national guideline for adult pancreatic cancer, notable for clear, actionable pathways on PERT prescribing, biliary stent selection, dietitian referral, and psychological support.',
      },
      keyUpdates: {
        zh: [
          '明确 PERT 处方规范：推荐对所有接受胰腺切除术或不可切除胰腺癌患者常规评估并给予肠溶胰酶替代治疗，配合专职临床营养师随访。',
          '黄疸引流与影像路径：推荐确诊前常规行增强胰腺协议 CT 与 FDG-PET/CT（拟手术者）排除隐匿转移；可切除黄疸患者仅在特定指征下术前减黄。',
          '心理与症状支持：将焦虑/抑郁筛查、疼痛管理（含腹腔神经丛阻滞评估）及患者信息沟通写入标准照护路径。',
        ],
        en: [
          'Structured PERT guidance: Recommends enteric-coated pancreatin for all patients with unresectable pancreatic cancer or after pancreatic resection, supported by specialist dietitians.',
          'Imaging & biliary drainage: Recommends pancreatic-protocol CT plus FDG-PET/CT for surgical candidates to detect occult metastases; avoids routine preoperative biliary drainage unless indicated.',
          'Supportive & psychological care: Embeds distress screening, pain management (including celiac plexus block consideration), and structured patient communication.',
        ],
      },
      recommendedRegimens: [
        {
          stage: { zh: '营养与支持照护', en: 'Nutrition & Supportive Care' },
          regimen: {
            zh: '肠溶胰酶（PERT）随餐滴定 + 专职营养师评估 + 早期疼痛/腹腔神经丛阻滞评估',
            en: 'Enteric-coated PERT with meals + Specialist Dietitian + Early Pain / Celiac Plexus Block Review',
          },
          note: {
            zh: '高实用度支持治疗清单，适合作为患者日常照护与复诊沟通核对表。',
            en: 'Highly practical supportive-care checklist for routine follow-up and symptom management.',
          },
        },
      ],
      tags: {
        zh: ['NICE NG85', 'PERT胰酶', '临床营养', 'PET-CT分期', '疼痛管理'],
        en: ['NICE NG85', 'PERT', 'Clinical Nutrition', 'PET-CT Staging', 'Pain Management'],
      },
      autoCheck: {
        pubmedQuery: '"NG85"[Title/Abstract] AND "pancreatic cancer"[Title/Abstract]',
        versionRegex: 'NG85',
        trustedHosts: ['www.nice.org.uk', 'nice.org.uk'],
      },
      verification: {
        checkedAt: '2026-12-27T08:00:00Z',
        status: 'ok',
        httpStatus: 200,
        resolvedUrl: 'https://www.nice.org.uk/guidance/ng85',
        detectedVersion: 'NG85',
        versionChanged: false,
      },
    },
  ],
};

export function normalizeGuidelineLocale(language?: string): 'zh' | 'en' {
  if (!language) return 'zh';
  const lower = language.toLowerCase();
  if (lower.startsWith('zh') || lower === 'cn' || lower === 'tw') return 'zh';
  return 'en';
}

export async function loadGuidelinesSnapshot(
  fetcher: typeof fetch = fetch
): Promise<GuidelinesSnapshot> {
  try {
    const res = await fetcher('/snapshots/guidelines.json', {
      cache: 'no-cache',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return BASELINE_GUIDELINES_SNAPSHOT;
    const data = (await res.json()) as Partial<GuidelinesSnapshot>;
    if (!data || !Array.isArray(data.guidelines) || data.guidelines.length === 0) {
      return BASELINE_GUIDELINES_SNAPSHOT;
    }
    return {
      schemaVersion: data.schemaVersion ?? BASELINE_GUIDELINES_SNAPSHOT.schemaVersion,
      updatedAt: data.updatedAt ?? BASELINE_GUIDELINES_SNAPSHOT.updatedAt,
      schedule: 'monthly',
      nextScheduledCheck: data.nextScheduledCheck ?? BASELINE_GUIDELINES_SNAPSHOT.nextScheduledCheck,
      guidelines: data.guidelines,
    };
  } catch {
    return BASELINE_GUIDELINES_SNAPSHOT;
  }
}
