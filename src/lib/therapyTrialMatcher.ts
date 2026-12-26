import type { OSINTItem } from '../types';
import type { Therapy } from './therapyEvidence';

export type DiseaseCode = 'pancreatic' | 'lung' | 'ovarian' | 'breast' | 'biliary' | 'gastric';

export interface TrialRow {
  record_key: string;
  disease_code: DiseaseCode;
  source_id: string;
  registry_id: string;
  title: string;
  status: string | null;
  phase: string | null;
  first_registered_on: string | null;
  source_url: string | null;
  snapshot_date: string;
  payload: Record<string, unknown>;
}

export interface TrialLinkRow {
  left_record_key: string;
  right_record_key: string;
}

export interface MatchedTrial {
  row: TrialRow;
  matchKind: 'direct_ref' | 'drug_term';
  matchedTerm: string;
  displayDate: string;
  cnSites: string;
  hasChinaSite: boolean;
  isRecruiting: boolean;
}

export interface TherapyTrialMatchSummary {
  trials: MatchedTrial[];
  pancreaticCount: number;
  otherCancerCount: number;
  recruitingCount: number;
  chinaCount: number;
  primaryQuery: string;
}

export function textValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
}

export function cleanSiteSummary(raw: unknown): string {
  return textValue(raw).replace(/^\s*(?:单位[（(]医院[)）]\s*[:：]\s*)?[、，,\s]+/, '');
}

const GENERIC_ALIAS_TERMS = new Set([
  '泛ras',
  'panras',
  'pan-ras',
  '泛kras',
  'mtap缺失',
  '合成致死',
  '多肽疫苗',
  '个体化新抗原疫苗',
  'claudin18.2',
  'claudin 18.2',
  'kras g12v tcr-t',
  'kras',
  'gleam',
]);

function normalizeCompact(value: string): string {
  return value.toLowerCase().replace(/[\s._·/-]+/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractTherapyIdentifiers(drug: Therapy): {
  registryIds: string[];
  terms: string[];
  primaryQuery: string;
} {
  const registryIds = new Set<string>();
  for (const [label, url] of drug.refs) {
    for (const candidate of [label, url]) {
      const matches = candidate.match(/\b(?:NCT\d{8}|ChiCTR\d+|CTR\d+)\b/gi) || [];
      for (const id of matches) registryIds.add(id.toUpperCase());
    }
  }

  const rawParts: string[] = [];
  // For combination entries ("A + B"), anchor term matching on the primary investigational agent before "+"
  const primaryName = drug.name.includes('+') ? drug.name.split('+')[0] : drug.name;
  const partnerTerms = drug.name.includes('+')
    ? new Set(
        drug.name
          .split('+')
          .slice(1)
          .flatMap((part) => part.split(/[·\s]+/))
          .map((token) => normalizeCompact(token))
          .filter((token) => token.length >= 4)
      )
    : new Set<string>();

  for (const seg of primaryName.split('·')) {
    const cleaned = seg.trim();
    if (cleaned) rawParts.push(cleaned);
  }
  if (drug.aliases) {
    const aliasText = drug.aliases.trim();
    const multiWordPatterns = aliasText.match(
      /\b(?:RASolute\s*\d+|NAPOLI\s*\d+|AMPLIFY-\d+P|irinotecan\s+liposome|satricabtagene\s+autoleucel|RMC-?\d+|AMG\s*\d+|ELI-\d+\s*\d*P|MK-\d+)\b/gi
    );
    if (multiWordPatterns) rawParts.push(...multiWordPatterns.map((p) => p.trim()));
    for (const token of aliasText.split(/\s+/)) {
      const cleaned = token.trim();
      if (cleaned) rawParts.push(cleaned);
    }
  }

  const seenNormalized = new Set<string>();
  const terms: string[] = [];
  for (const raw of rawParts) {
    const lower = raw.toLowerCase();
    const compact = normalizeCompact(raw);
    if (!compact || GENERIC_ALIAS_TERMS.has(lower) || GENERIC_ALIAS_TERMS.has(compact)) continue;
    if (partnerTerms.has(compact) || (drug.name.includes('+') && /^rmc6236$/i.test(compact))) continue;
    if (/^\d+$/.test(compact)) continue;
    const isCjk = /[\u4e00-\u9fff]/.test(raw);
    if (!isCjk && compact.length < 4) continue;
    if (isCjk && compact.length < 3) continue;
    if (seenNormalized.has(compact)) continue;
    seenNormalized.add(compact);
    terms.push(raw);
  }

  const primaryQuery = terms[0] || [...registryIds][0] || drug.name.split('·')[0].trim();
  return { registryIds: [...registryIds], terms, primaryQuery };
}

function hasChinaPresence(row: TrialRow): boolean {
  if (row.payload.cn === true) return true;
  if (cleanSiteSummary(row.payload.cnSites).length > 0) return true;
  return stringList(row.payload.countries).some((c) => /china|中国/i.test(c));
}

function isActivelyRecruiting(status: string | null): boolean {
  if (!status) return false;
  return status === '招募中' || (/\brecruiting\b/i.test(status) && !/not\s+yet|not\s+recruiting/i.test(status));
}

function matchesTermInText(term: string, rawHaystack: string, compactHaystack: string): boolean {
  const isCjk = /[\u4e00-\u9fff]/.test(term);
  if (isCjk) {
    return rawHaystack.includes(term);
  }
  const hasCodeShape = /^[a-z]{1,6}[- ]?\d{2,6}[a-z]?$/i.test(term.trim());
  if (hasCodeShape) {
    const flexible = term.trim().replace(/[- ]+/g, '[-\\s]?');
    const regex = new RegExp(`(?:^|[^a-z0-9])${flexible}(?:$|[^a-z0-9])`, 'i');
    return regex.test(rawHaystack);
  }
  const escaped = escapeRegExp(term.trim());
  const wordRegex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
  if (wordRegex.test(rawHaystack)) return true;
  const compactTerm = normalizeCompact(term);
  return compactTerm.length >= 7 && compactHaystack.includes(compactTerm);
}

export function matchTrialsForTherapy(drug: Therapy, rows: TrialRow[]): TherapyTrialMatchSummary {
  const { registryIds, terms, primaryQuery } = extractTherapyIdentifiers(drug);
  const refSet = new Set(registryIds);

  const matched: MatchedTrial[] = [];
  for (const row of rows) {
    const regUpper = row.registry_id.trim().toUpperCase();
    const displayDate = textValue(row.payload.date) || row.first_registered_on || '';
    const cnSites = cleanSiteSummary(row.payload.cnSites);
    const hasChinaSite = hasChinaPresence(row);
    const isRecruiting = isActivelyRecruiting(row.status);

    if (refSet.has(regUpper)) {
      matched.push({
        row,
        matchKind: 'direct_ref',
        matchedTerm: regUpper,
        displayDate,
        cnSites,
        hasChinaSite,
        isRecruiting,
      });
      continue;
    }

    const haystack = [
      row.registry_id,
      row.title,
      textValue(row.payload.protocol),
      textValue(row.payload.other),
      ...stringList(row.payload.drugs),
    ]
      .filter(Boolean)
      .join(' | ');
    const compactHaystack = normalizeCompact(haystack);

    const hit = terms.find((term) => matchesTermInText(term, haystack, compactHaystack));
    if (hit) {
      matched.push({
        row,
        matchKind: 'drug_term',
        matchedTerm: hit,
        displayDate,
        cnSites,
        hasChinaSite,
        isRecruiting,
      });
    }
  }

  matched.sort((a, b) => {
    if (a.matchKind !== b.matchKind) return a.matchKind === 'direct_ref' ? -1 : 1;
    const aPan = a.row.disease_code === 'pancreatic' ? 0 : 1;
    const bPan = b.row.disease_code === 'pancreatic' ? 0 : 1;
    if (aPan !== bPan) return aPan - bPan;
    if (a.isRecruiting !== b.isRecruiting) return a.isRecruiting ? -1 : 1;
    return b.displayDate.localeCompare(a.displayDate) || a.row.record_key.localeCompare(b.row.record_key);
  });

  const pancreaticCount = matched.filter((m) => m.row.disease_code === 'pancreatic').length;
  return {
    trials: matched,
    pancreaticCount,
    otherCancerCount: matched.length - pancreaticCount,
    recruitingCount: matched.filter((m) => m.isRecruiting).length,
    chinaCount: matched.filter((m) => m.hasChinaSite).length,
    primaryQuery,
  };
}

export function matchNewsForTherapy(drug: Therapy, items: OSINTItem[], limit = 5): OSINTItem[] {
  if (!items.length) return [];
  const { registryIds, terms } = extractTherapyIdentifiers(drug);
  const refSet = new Set(registryIds);

  const hits = items.filter((item) => {
    if (item.clinicalTrialId && refSet.has(item.clinicalTrialId.trim().toUpperCase())) {
      return true;
    }
    const haystack = [
      item.title,
      item.summary,
      item.clinicalTrialId || '',
      ...(item.entities || []),
      ...(item.topicTags || []),
    ]
      .filter(Boolean)
      .join(' | ');
    const compactHaystack = normalizeCompact(haystack);
    return terms.some((term) => matchesTermInText(term, haystack, compactHaystack));
  });

  return hits
    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
    .slice(0, limit);
}
