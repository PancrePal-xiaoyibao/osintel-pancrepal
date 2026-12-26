import type { OSINTItem } from '../../types';

export interface FeedQualityOptions {
  now?: Date;
  /** Default false: excludes >18mo news/guidelines and >3yr clinical papers/trials. */
  includeArchive?: boolean;
  /** Default false: excludes pure animal/in-vitro studies without clinical patient signals. */
  includePreclinical?: boolean;
  newsMaxAgeDays?: number;
  clinicalMaxAgeDays?: number;
}

export interface QualityEvaluation {
  keep: boolean;
  rejectReason?: 'too_old' | 'preclinical_only' | 'missing_title';
  ageDays: number | null;
  isPreclinicalOnly: boolean;
  score: number;
}

const DEFAULT_NEWS_MAX_AGE_DAYS = 540; // ~18 months for news / guidelines / policy
const DEFAULT_CLINICAL_MAX_AGE_DAYS = 1095; // ~3 years for trials / drugs / surgery

const PRECLINICAL_PATTERN =
  /\b(mouse|mice|murine|xenograft|rat model|rats|zebrafish|in vitro|cell line|cell lines|organoid model|preclinical|in silico|molecular docking)\b|小鼠|裸鼠|动物模型|体外细胞|细胞系/i;

const CLINICAL_PATIENT_PATTERN =
  /\b(patient|patients|phase\s*(?:i|ii|iii|iv|1|2|3|4)|clinical trial|randomized|rct|fda|nmpa|ema|nccn|csco|asco|esmo|overall survival|progression[- ]free|response rate|orr|pfs|mos|real[- ]world|adjuvant|neoadjuvant|metastatic|resectable|unresectable|first[- ]line|second[- ]line|guideline|consensus)\b|患者|临床试验|随机对照|指南|共识|获批|批准|总生存|无进展生存|缓解率|一线|二线|新辅助|辅助治疗|转移性|可切除/i;

const HIGH_AUTHORITY_SOURCE_PATTERN =
  /\b(fda|nmpa|nccn|csco|nejm|new england journal|lancet|jama|jco|journal of clinical oncology|asco|esmo|nature medicine|annals of oncology|gastroenterology|clinicaltrials\.gov|pubmed)\b/i;

const MAJOR_MILESTONE_PATTERN =
  /\b(fda approv|nmpa|breakthrough therapy|accelerated approval|nccn|csco|phase\s*(?:iii|3)|pivotal|guideline update|consensus)\b|批准|获批|突破性疗法|三期|III\s*期|指南更新|诊疗共识/i;

const PDAC_ACTIONABLE_PATTERN =
  /\b(kras|g12d|g12v|g12c|g12r|pan[- ]ras|cldn18\.2|claudin\s*18\.2|mtap|prmt5|brca|parp|b7[- ]h3|adc|car[- ]t|tcr[- ]t|vaccine|daraxonrasib|rmc[- ]6236|rmc[- ]9805|hrs[- ]4642|gfh375|yl201|ct041|ibi343|nalirifox|folfirinox|onivyde|whipple|pdac|pancreatic ductal|pancreatic cancer)\b|胰腺癌|胰腺导管腺癌|靶向|免疫|疫苗|脂质体伊立替康|新辅助/i;

const PATIENT_CARE_PATTERN =
  /\b(nutrition|pert|pancreatic enzyme|pain management|palliative|symptom|quality of life|survivorship|psychological|supportive care)\b|营养|胰酶|止痛|疼痛|姑息|心理|康复|生活质量/i;

export function computeAgeDays(publishedAt: string | null | undefined, now = new Date()): number | null {
  if (!publishedAt || typeof publishedAt !== 'string') return null;
  const ts = Date.parse(publishedAt);
  if (!Number.isFinite(ts)) return null;
  return Math.max(0, (now.getTime() - ts) / 86_400_000);
}

function isStrictNewsCategory(item: Pick<OSINTItem, 'category' | 'sourceType'>): boolean {
  return (
    item.category === 'oncology' ||
    item.category === 'policy' ||
    item.category === 'patient_resource' ||
    item.sourceType === 'policy'
  );
}

export function evaluateFeedItemQuality(
  item: Pick<
    OSINTItem,
    'title' | 'summary' | 'source' | 'publishedAt' | 'category' | 'evidenceLevel' | 'sourceType' | 'entities' | 'topicTags'
  >,
  options: FeedQualityOptions = {}
): QualityEvaluation {
  const now = options.now ?? new Date();
  const title = (item.title || '').trim();
  if (!title) {
    return { keep: false, rejectReason: 'missing_title', ageDays: null, isPreclinicalOnly: false, score: 1.0 };
  }

  const ageDays = computeAgeDays(item.publishedAt, now);
  const newsLimit = options.newsMaxAgeDays ?? DEFAULT_NEWS_MAX_AGE_DAYS;
  const clinicalLimit = options.clinicalMaxAgeDays ?? DEFAULT_CLINICAL_MAX_AGE_DAYS;
  const maxAge = isStrictNewsCategory(item) ? newsLimit : clinicalLimit;

  const text = [
    title,
    item.summary || '',
    item.source || '',
    ...(item.entities || []),
    ...(item.topicTags || []),
  ].join(' ');

  const hasPreclinical = PRECLINICAL_PATTERN.test(text);
  const hasClinical = CLINICAL_PATIENT_PATTERN.test(text) || item.category === 'trial';
  const isPreclinicalOnly = hasPreclinical && !hasClinical;

  // Freshness score (0 - 3.5)
  let freshnessScore = 0.0;
  if (ageDays === null) {
    freshnessScore = 0.2;
  } else if (ageDays <= 7) {
    freshnessScore = 3.5;
  } else if (ageDays <= 30) {
    freshnessScore = 3.0;
  } else if (ageDays <= 90) {
    freshnessScore = 2.4;
  } else if (ageDays <= 180) {
    freshnessScore = 1.8;
  } else if (ageDays <= 365) {
    freshnessScore = 1.2;
  } else if (ageDays <= 730) {
    freshnessScore = 0.6;
  } else if (ageDays <= 1095) {
    freshnessScore = 0.2;
  } else {
    freshnessScore = -1.5;
  }

  // Evidence & authority score (0 - 3.5)
  const evidenceBase =
    item.evidenceLevel === 'A'
      ? 2.2
      : item.evidenceLevel === 'B'
        ? 1.5
        : item.evidenceLevel === 'C'
          ? 0.8
          : 0.2;
  const authorityBonus = HIGH_AUTHORITY_SOURCE_PATTERN.test(`${item.source || ''} ${title}`) ? 1.2 : 0.0;

  // Patient & clinical actionability score (0 - 3.0)
  let clinicalScore = 0;
  if (MAJOR_MILESTONE_PATTERN.test(text)) clinicalScore += 1.5;
  if (PDAC_ACTIONABLE_PATTERN.test(text)) clinicalScore += 1.0;
  if (PATIENT_CARE_PATTERN.test(text)) clinicalScore += 0.5;
  clinicalScore = Math.min(3.0, clinicalScore);

  // Quality deductions
  let penalty = 0;
  const cleanSummary = (item.summary || '').replace(/<[^>]+>/g, '').trim();
  if (cleanSummary.length < 20) penalty += 1.2;
  if (isPreclinicalOnly) penalty += 2.5;

  const rawScore = freshnessScore + evidenceBase + authorityBonus + clinicalScore - penalty;
  const score = Number(Math.max(1.0, Math.min(10.0, rawScore)).toFixed(1));

  if (!options.includeArchive && ageDays !== null && ageDays > maxAge) {
    return { keep: false, rejectReason: 'too_old', ageDays, isPreclinicalOnly, score };
  }
  if (!options.includePreclinical && isPreclinicalOnly) {
    return { keep: false, rejectReason: 'preclinical_only', ageDays, isPreclinicalOnly, score };
  }

  return { keep: true, ageDays, isPreclinicalOnly, score };
}

export function filterAndRankFeedItems<T extends OSINTItem>(
  items: T[],
  options: FeedQualityOptions = {}
): {
  items: T[];
  filteredOutCount: number;
  rejectedByReason: { too_old: number; preclinical_only: number; missing_title: number };
} {
  const now = options.now ?? new Date();
  const rejectedByReason = { too_old: 0, preclinical_only: 0, missing_title: 0 };
  const kept: Array<{ item: T; score: number; ts: number }> = [];

  for (const item of items) {
    const evaluation = evaluateFeedItemQuality(item, { ...options, now });
    if (!evaluation.keep) {
      if (evaluation.rejectReason) rejectedByReason[evaluation.rejectReason] += 1;
      continue;
    }
    const ts = Date.parse(item.publishedAt || '') || 0;
    const freshnessMinutes =
      evaluation.ageDays !== null ? Math.round(evaluation.ageDays * 1440) : item.freshnessMinutes;
    const updatedItem: T = {
      ...item,
      importanceScore: evaluation.score,
      freshnessMinutes,
    };
    kept.push({ item: updatedItem, score: evaluation.score, ts });
  }

  kept.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.ts - a.ts;
  });

  return {
    items: kept.map((entry) => entry.item),
    filteredOutCount: items.length - kept.length,
    rejectedByReason,
  };
}
