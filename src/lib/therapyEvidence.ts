// Curated public evidence. A trial link is not a live recruitment or approval claim.
export const reviewedOn = '2026-12-26';
export const groups = {
  targeted: ['靶向', 'Targeted'], adc: ['抗体偶联药物', 'ADC'],
  immune: ['免疫', 'Immunotherapy'], cell: ['细胞治疗', 'Cell therapy'],
  vaccine: ['疫苗', 'Vaccines'], chemo: ['化疗', 'Chemotherapy'],
};
export const levels = {
  fda: ['美国 FDA 批准', 'US FDA approval'],
  accelerated: ['美国加速批准', 'US accelerated approval'],
  study: ['临床研究', 'Clinical research'], early: ['早期数据', 'Early data'],
  negative: ['主要终点未达到', 'Primary endpoint missed'],
  exploratory: ['机制探索', 'Exploratory'], external: ['其他癌种证据', 'Other cancer'],
};
type Ref = [string, string];
const paper = (id: string): Ref => ['PubMed · ' + id, 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/'];
const trial = (id: string): Ref => [id, 'https://clinicaltrials.gov/study/' + id];
const fda = (slug: string): Ref => ['FDA', 'https://www.fda.gov/drugs/cancer-approvals/' + slug];
export interface Therapy {
  name: string;
  target: string;
  group: keyof typeof groups;
  level: keyof typeof levels;
  aliases?: string;
  evidence: [string, string];
  refs: Ref[];
}

export const therapies: Therapy[] = [
  {
    name: 'Daraxonrasib · RMC-6236', target: 'RAS(ON) · Multi-RAS', aliases: '泛RAS Pan-RAS 泛KRAS Rasonque RASolute 302',
    group: 'targeted', level: 'fda',
    evidence: [
      '美国适应证为既往接受过至少一种系统治疗或不适合多药系统治疗的成人转移性胰腺腺癌。经治人群 III 期研究中，药物组与化疗组中位总生存期在 RAS G12 亚组为 13.2 与 6.6 个月，在总体人群为 13.2 与 6.7 个月。',
      'US indication: adults with metastatic pancreatic adenocarcinoma after at least one systemic treatment or ineligible for multiagent systemic therapy. In the previously treated phase III trial, median OS versus chemotherapy was 13.2 vs 6.6 months in RAS G12 and 13.2 vs 6.7 months overall.',
    ],
    refs: [fda('fda-approves-daraxonrasib-metastatic-pancreatic-adenocarcinoma'), paper('42223072'), trial('NCT06625320')],
  },
  {
    name: 'Zoldonrasib · RMC-9805', target: 'KRAS G12D(ON)', aliases: 'RASolute 305',
    group: 'targeted', level: 'study',
    evidence: ['RASolute 305 是一线 III 期研究，在转移性 KRAS G12D 胰腺腺癌中比较化疗联合该抑制剂或安慰剂。尚不能据登记判断获益。',
      'RASolute 305 compares first-line chemotherapy plus inhibitor or placebo in metastatic KRAS G12D pancreatic adenocarcinoma. Phase III registration does not establish benefit.'],
    refs: [trial('NCT07621718'), ['RASolute 305', 'https://medicalaffairs.revmed.com/assets/us-rasolute-305-clinical-trial-card-1.pdf']],
  },
  {
    name: 'HRS-4642', target: 'KRAS G12D', group: 'targeted', level: 'study',
    evidence: ['晚期胰腺癌已有联合化疗的 Ib/II 期论文，另有一线联合吉西他滨和白蛋白紫杉醇的 III 期登记。另有经治转移性患者联合阿得贝利单抗的 I/II 期研究，两种方案的数据应分开解读。',
      'Phase Ib/II chemotherapy combinations in advanced disease and a separate phase I/II adebrelimab combination in previously treated metastatic disease have distinct populations and outcomes. A first-line phase III chemotherapy combination is registered.'],
    refs: [paper('42426224'), paper('42748921'), trial('NCT07232875')],
  },
  {
    name: 'GFH375 · VS-7375', aliases: 'GF375', target: 'KRAS G12D · ON/OFF', group: 'targeted', level: 'study',
    evidence: ['口服抑制剂，作用于活化和非活化状态。已有经治实体瘤 I 期论文，申办方报告胰腺癌单药进入 III 期。突破性疗法认定不等于上市批准。',
      'Oral inhibitor of both KRAS states. Phase I data include previously treated solid tumors. The sponsor reports phase III development in pancreatic cancer. Breakthrough designation does not confer approval.'],
    refs: [paper('42745055'), trial('NCT06500676'), trial('NCT07262567'), ['GenFleet', 'https://www.genfleet.com/press_release-236']],
  },
  {
    name: 'GFH276', aliases: 'GF276 泛RAS', target: 'Pan-RAS · Molecular glue', group: 'targeted', level: 'early',
    evidence: ['口服分子胶类泛 RAS 抑制剂。ESMO 2026 披露的 Ia 期剂量递增研究包含多种 RAS 突变和胰腺癌患者，尚缺随机对照结论。',
      'Oral pan-RAS molecular glue. The phase Ia escalation reported at ESMO 2026 included pancreatic cancer and multiple RAS variants. Randomized benefit remains unproven.'],
    refs: [['GenFleet · ESMO 2026', 'https://www.genfleet.com/en/press_release-123'], trial('NCT07198321')],
  },
  {
    name: 'Sotorasib · AMG 510', aliases: '索托拉西布', target: 'KRAS G12C', group: 'targeted', level: 'early',
    evidence: ['经治转移性 G12C 胰腺癌的 I/II 期合并分析中，38 人中 8 人确认缓解，约 21%。不适用于解释 G12D 或 G12V。',
      'In a pooled phase I/II analysis of pretreated metastatic G12C pancreatic cancer, 8 of 38 had a confirmed response (21%). These data do not cover G12D or G12V.'],
    refs: [paper('36546651')],
  },
  {
    name: 'Vopimetostat · TNG462 + Daraxonrasib', target: 'MTAP loss · PRMT5 + RAS', aliases: 'MTAP缺失 合成致死 RMC6236',
    group: 'targeted', level: 'early',
    evidence: ['MTAP 缺失且 RAS 突变的胰腺导管腺癌。早期报告 11/12 缓解，其中 9 例当时已确认。申办方更新至 2026-08-20，二、三线可评价 22 人，ORR 为 82%。同一联合方案的不同数据截点，不能推广至所有 PRMT5 组合。',
      'MTAP-deleted, RAS-mutant PDAC. Initially 11/12 responded, nine confirmed at cutoff. The sponsor reported 82% ORR in 22 evaluable second/third-line patients as of 20 Aug 2026. These are successive data cuts for one combination.'],
    refs: [trial('NCT06922591'), ['ASCO Daily News', 'https://dailynews.ascopubs.org/do/targeting-mtap-deletions-prmt5-and-ras-inhibitors-show-clinical-promise'], ['Tango · SEC', 'https://www.sec.gov/Archives/edgar/data/1819133/000119312526429423/d151613dex991.htm']],
  },
  {
    name: 'Olaparib · 奥拉帕利', target: 'gBRCA1/2 · PARP', group: 'targeted', level: 'study',
    evidence: ['POLO 研究针对携带胚系 BRCA 突变、一线含铂化疗至少 16 周未进展的转移性患者。维持治疗改善无进展生存期，最终总生存期差异未达到统计学显著性。',
      'POLO studied maintenance after at least 16 weeks without progression on first-line platinum in metastatic germline BRCA-mutated disease. PFS improved, but final OS did not differ significantly.'],
    refs: [paper('35834777'), trial('NCT02184195')],
  },
  {
    name: 'Zenocutuzumab · Bizengri', target: 'NRG1 fusion · HER2 × HER3', group: 'targeted', level: 'accelerated',
    evidence: ['美国加速批准覆盖既往系统治疗期间或之后进展、携带 NRG1 融合的晚期不可切除或转移性胰腺腺癌成人患者。需区分融合与普通表达升高。',
      'US accelerated approval covers adults with advanced unresectable or metastatic NRG1 fusion-positive pancreatic adenocarcinoma progressing on or after systemic therapy. Expression alone does not establish a fusion.'],
    refs: [fda('fda-grants-accelerated-approval-zenocutuzumab-zbco-non-small-cell-lung-cancer-and-pancreatic'), trial('NCT02912949')],
  },
  {
    name: 'YL201 · Tambotatug pelitecan', target: 'B7-H3 · CD276', group: 'adc', level: 'early',
    evidence: ['ASCO 2026 摘要 4208 报告经治晚期胰腺导管腺癌的 I/II 期单药扩展队列。另有吉西他滨方案失败后的 III 期随机对照登记，尚不能从登记得出获益结论。',
      'ASCO 2026 abstract 4208 reported a phase I/II monotherapy expansion in previously treated advanced PDAC. A phase III comparison after gemcitabine-based treatment failure is registered. Registration does not establish benefit.'],
    refs: [['ASCO · 4208', 'https://doi.org/10.1200/JCO.2026.44.16_suppl.4208'], trial('NCT06057922'), trial('NCT07803783')],
  },
  {
    name: 'IBI343', target: 'CLDN18.2 · Claudin 18.2', group: 'adc', level: 'study',
    evidence: ['靶向 CLDN18.2 的 ADC。III 期 G-HOPE-002 研究经治患者单药治疗，另有交界可切除胰腺癌新辅助联合化疗研究，需按具体试验核对表达阈值和疾病阶段。',
      'Phase III G-HOPE-002 studies this ADC as monotherapy after prior treatment. A separate neoadjuvant trial combines it with chemotherapy in borderline resectable disease. Check the specific expression threshold and disease setting.'],
    refs: [trial('NCT07066098'), trial('NCT07415525')],
  },
  {
    name: 'SKB264 · Sacituzumab tirumotecan', aliases: 'MK-2870 芦康沙妥珠单抗', target: 'TROP2', group: 'adc', level: 'external',
    evidence: ['此处引用的是肺癌研究，仅作跨癌种追踪。不能据此给出胰腺癌用药剂量或预期疗效。',
      'The cited lung cancer trial is cross-indication context only. It cannot establish dosing or efficacy in pancreatic cancer.'],
    refs: [trial('NCT05870319')],
  },
  {
    name: 'CT041 · Satri-cel', target: 'CLDN18.2 · CAR-T', aliases: 'satricabtagene autoleucel Claudin18.2', group: 'cell', level: 'early',
    evidence: ['两项早期研究合并分析纳入经治难治性转移性胰腺癌患者，报告 ORR 16.7%。没有与单抗或 ADC 直接比较，不能据此判断优劣。',
      'A pooled analysis of two early studies in refractory metastatic pancreatic cancer reported 16.7% ORR. No head-to-head comparison with antibodies or ADCs was made.'],
    refs: [paper('38788174'), trial('NCT03874897'), trial('NCT04581473')],
  },
  {
    name: 'KRAS G12V TCR-T', target: 'KRAS G12V · HLA-A*11:01', group: 'cell', level: 'early',
    evidence: ['单臂 I/II 期研究使用自体 T 细胞，识别特定 HLA 呈递的突变肽。仅知道 G12V 无法确定是否符合研究条件。',
      'A single-arm phase I/II study used autologous T cells recognizing an HLA-restricted mutant peptide. G12V alone does not establish eligibility.'],
    refs: [paper('41814655')],
  },
  {
    name: 'Zolbetuximab · GLEAM', aliases: '佐妥昔单抗 Claudin18.2', target: 'CLDN18.2 · mAb', group: 'immune', level: 'negative',
    evidence: ['转移性胰腺癌 II 期 GLEAM 中，单抗联合化疗未达到总生存期主要终点。结果限于该方案和研究人群，不能否定整类抗体，也不能证明 CAR-T 更优。',
      'Phase II GLEAM missed its primary OS endpoint for this antibody plus chemotherapy in metastatic pancreatic cancer. This does not invalidate all antibodies or establish CAR-T superiority.'],
    refs: [['Astellas · GLEAM', 'https://newsroom.astellas.com/2025-10-13-Astellas-Confirms-Phase-2-GLEAM-Trial-Did-Not-Meet-Primary-Endpoint-of-Overall-Survival-in-Patients-with-Metastatic-Pancreatic-Cancer/'], trial('NCT03816163')],
  },
  {
    name: 'Pembrolizumab · 帕博利珠单抗', target: 'PD-1 · MSI-H / dMMR', group: 'immune', level: 'study',
    evidence: ['KEYNOTE-158 纳入 MSI-H 或 dMMR 的多种经治非结直肠癌，包括胰腺癌。不能将跨瘤种缓解率视为一般胰腺癌患者的预期值。',
      'KEYNOTE-158 included previously treated MSI-H or dMMR noncolorectal cancers including pancreatic cancer. Pooled response rates cannot be generalized to unselected PDAC.'],
    refs: [paper('31682550'), trial('NCT02628067')],
  },
  {
    name: 'S-531011', target: 'CCR8 · Treg', group: 'immune', level: 'exploratory',
    evidence: ['研究通过清除肿瘤内表达 CCR8 的调节性 T 细胞减轻免疫抑制。所引为机制研究，不能据此判断胰腺癌患者的临床获益。',
      'Preclinical work investigates depletion of CCR8-expressing intratumoral regulatory T cells. This source does not establish clinical benefit in pancreatic cancer.'],
    refs: [paper('37420296')],
  },
  {
    name: 'Autogene cevumeran · BNT122', aliases: '个体化新抗原疫苗 RO7198457', target: 'mRNA · Neoantigens', group: 'vaccine', level: 'study',
    evidence: ['术后个体化新抗原疫苗。早期研究观察到持续的 T 细胞应答，随机研究评估疫苗联合阿替利珠单抗和 mFOLFIRINOX，免疫应答不能代替生存终点。',
      'Personalized postoperative neoantigen vaccine. Durable T-cell responses were observed early. A randomized trial evaluates vaccination plus atezolizumab and mFOLFIRINOX. Immune responses alone do not establish survival benefit.'],
    refs: [paper('39972124'), trial('NCT05968326')],
  },
  {
    name: 'Camupepimut · ELI-002 7P', target: 'Mutant KRAS · Peptide', aliases: 'AMPLIFY-7P 多肽疫苗', group: 'vaccine', level: 'negative',
    evidence: ['AMPLIFY-7P 随机 II 期研究针对完成标准治疗的 KRAS 突变胰腺导管腺癌患者，未达到无病生存期主要终点。',
      'The randomized phase II AMPLIFY-7P trial in KRAS-mutated PDAC after standard treatment missed its primary disease-free survival endpoint.'],
    refs: [paper('42919966'), trial('NCT05726864')],
  },
  {
    name: '脂质体伊立替康 · Onivyde', aliases: '伊立替康脂质体 irinotecan liposome NALIRIFOX NAPOLI 3', target: 'nal-IRI · TOP1', group: 'chemo', level: 'fda',
    evidence: ['美国 FDA 于 2024 年批准脂质体伊立替康联合奥沙利铂、氟尿嘧啶及亚叶酸用于转移性胰腺腺癌一线治疗。此处证据限定为脂质体制剂和该联合方案。',
      'In 2024 the FDA approved liposomal irinotecan with oxaliplatin, fluorouracil and leucovorin for first-line metastatic pancreatic adenocarcinoma. This evidence is formulation- and regimen-specific.'],
    refs: [fda('fda-approves-irinotecan-liposome-first-line-treatment-metastatic-pancreatic-adenocarcinoma'), trial('NCT04083235')],
  },
];

export function matchesTherapy(drug: Therapy, query: string) {
  const normalize = (s: string) => s.toLowerCase().replace(/[\s.·/-]/g, '');
  const fields = [drug.name, drug.target, drug.aliases || '', drug.group, ...groups[drug.group], ...drug.refs.map(([label]) => label)];
  return query.trim().split(/\s+/).every(word => fields.some(field => normalize(field).includes(normalize(word))));
}
